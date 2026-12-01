import { randomUUID, timingSafeEqual } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  AiUsageFeature,
  Prisma,
  PrismaClient,
} from "../generated/prisma/client.js";
import {
  getAiDailyLimit,
  getVietnamDateKey,
  getVietnamDayEnd,
  isPremiumActive,
  isPremiumAiQuotaActive,
  isRevenueCatTrialPeriod,
} from "./premiumEntitlements.js";
import "dotenv/config";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });
const premiumEntitlementId =
  process.env.REVENUECAT_ENTITLEMENT_ID?.trim() || "premium";
const AI_FEATURES = Object.values(AiUsageFeature);

type Quota = {
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
};

type PremiumStatus = {
  isPremium: boolean;
  isTrial: boolean;
  expiresAt: string | null;
  productId: string | null;
  store: string | null;
  quotas: Record<AiUsageFeature, Quota>;
};

const isPremiumUser = (
  user: { isPremium: boolean; premiumExpiresAt: Date | null },
  now: Date,
) => isPremiumActive(user.isPremium, user.premiumExpiresAt, now);

const getQuotaSnapshot = async (
  userId: string,
  isPremium: boolean,
  now: Date,
): Promise<Record<AiUsageFeature, Quota>> => {
  const dateKey = getVietnamDateKey(now);
  const counters = await prisma.aiUsageCounter.findMany({
    where: { userId, dateKey },
    select: { feature: true, used: true },
  });
  const counts = new Map(
    counters.map(({ feature, used }) => [feature, used]),
  );
  const resetsAt = getVietnamDayEnd(dateKey).toISOString();

  return Object.fromEntries(
    AI_FEATURES.map((feature) => {
      const used = counts.get(feature) ?? 0;
      const limit = getAiDailyLimit(feature, isPremium);
      return [
        feature,
        { used, limit, remaining: Math.max(0, limit - used), resetsAt },
      ];
    }),
  ) as Record<AiUsageFeature, Quota>;
};

export const getPremiumStatus = async (
  userId: string,
): Promise<PremiumStatus | null> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      isPremium: true,
      premiumIsTrial: true,
      premiumExpiresAt: true,
      premiumProductId: true,
      premiumStore: true,
    },
  });
  if (!user) return null;

  const now = new Date();
  const isPremium = isPremiumUser(user, now);
  const isTrial = isPremium && user.premiumIsTrial;
  return {
    isPremium,
    isTrial,
    expiresAt: user.premiumExpiresAt?.toISOString() ?? null,
    productId: user.premiumProductId,
    store: user.premiumStore,
    quotas: await getQuotaSnapshot(
      userId,
      isPremiumAiQuotaActive(isPremium, isTrial, user.premiumExpiresAt, now),
      now,
    ),
  };
};

export class PremiumUserNotFoundError extends Error {
  constructor() {
    super("Tài khoản không tồn tại.");
    this.name = "PremiumUserNotFoundError";
  }
}

export const consumeAiQuota = async (
  userId: string,
  feature: AiUsageFeature,
) => {
  const now = new Date();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      isPremium: true,
      premiumIsTrial: true,
      premiumExpiresAt: true,
    },
  });
  if (!user) throw new PremiumUserNotFoundError();

  const isPremium = isPremiumUser(user, now);
  const isTrial = isPremium && user.premiumIsTrial;
  const hasPremiumAiQuota = isPremiumAiQuotaActive(
    isPremium,
    isTrial,
    user.premiumExpiresAt,
    now,
  );
  const limit = getAiDailyLimit(feature, hasPremiumAiQuota);
  const dateKey = getVietnamDateKey(now);
  const rows = await prisma.$queryRaw<Array<{ used: number }>>`
    INSERT INTO "AiUsageCounter" (
      "id", "userId", "dateKey", "feature", "used", "createdAt", "updatedAt"
    )
    VALUES (
      ${randomUUID()}, ${userId}, ${dateKey},
      ${feature}::"AiUsageFeature", 1, NOW(), NOW()
    )
    ON CONFLICT ("userId", "dateKey", "feature")
    DO UPDATE SET
      "used" = "AiUsageCounter"."used" + 1,
      "updatedAt" = NOW()
    WHERE "AiUsageCounter"."used" < ${limit}
    RETURNING "used"
  `;
  const currentUsed =
    rows[0]?.used ??
    (
      await prisma.aiUsageCounter.findUnique({
        where: {
          userId_dateKey_feature: { userId, dateKey, feature },
        },
        select: { used: true },
      })
    )?.used ??
    0;
  const quota: Quota = {
    used: currentUsed,
    limit,
    remaining: Math.max(0, limit - currentUsed),
    resetsAt: getVietnamDayEnd(dateKey).toISOString(),
  };

  return {
    allowed: rows.length > 0,
    isPremium,
    isTrial,
    quota,
  };
};

const asObject = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const readString = (value: unknown) =>
  typeof value === "string" && value.length > 0 ? value : null;

const readDate = (value: unknown): Date | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isPremiumEntitlementEvent = (event: Record<string, unknown>) => {
  const ids = event.entitlement_ids;
  return (
    Array.isArray(ids) &&
    ids.some((id) => id === premiumEntitlementId)
  );
};

const eventTypesThatGrantPremium = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "UNCANCELLATION",
  "PRODUCT_CHANGE",
  "TEMPORARY_ENTITLEMENT_GRANT",
]);

export const isValidRevenueCatAuthorization = (
  authorizationHeader: string | undefined,
) => {
  const expected = process.env.REVENUECAT_WEBHOOK_AUTHORIZATION;
  if (!expected || !authorizationHeader) return false;
  const expectedBuffer = Buffer.from(`Bearer ${expected}`);
  const receivedBuffer = Buffer.from(authorizationHeader);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
};

export const processRevenueCatWebhook = async (payload: unknown) => {
  const root = asObject(payload);
  const event = asObject(root?.event);
  const eventId = readString(event?.id);
  const eventType = readString(event?.type);
  if (!event || !eventId || !eventType) {
    return { accepted: false, duplicate: false };
  }

  const appUserId = readString(event.app_user_id);
  const eventDate =
    readDate(event.event_timestamp_ms) ?? new Date();
  const expirationDate = readDate(event.expiration_at_ms);
  const productId = readString(event.product_id);
  const store = readString(event.store);
  const isTrialPeriod = isRevenueCatTrialPeriod(event.period_type);
  const hasPremiumEntitlement = isPremiumEntitlementEvent(event);

  return prisma.$transaction(async (transaction) => {
    const inserted = await transaction.revenueCatWebhookEvent.createMany({
      data: [{ id: eventId, eventType, appUserId }],
      skipDuplicates: true,
    });
    if (inserted.count === 0) {
      return { accepted: true, duplicate: true };
    }

    if (!appUserId || !hasPremiumEntitlement) {
      return { accepted: true, duplicate: false };
    }

    await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "id" = ${appUserId} FOR UPDATE
    `;
    const user = await transaction.user.findUnique({
      where: { id: appUserId },
      select: {
        isPremium: true,
        premiumIsTrial: true,
        premiumExpiresAt: true,
        premiumUpdatedAt: true,
      },
    });
    if (!user) {
      throw new Error("RevenueCat app user ID does not match an account.");
    }
    if (
      user.premiumUpdatedAt &&
      user.premiumUpdatedAt.getTime() > eventDate.getTime()
    ) {
      return { accepted: true, duplicate: false };
    }

    let isPremium = isPremiumUser(user, new Date());
    let premiumIsTrial = user.premiumIsTrial;
    if (eventTypesThatGrantPremium.has(eventType)) {
      isPremium = !expirationDate || expirationDate.getTime() > Date.now();
      premiumIsTrial = isPremium && isTrialPeriod;
    } else if (eventType === "EXPIRATION") {
      isPremium = false;
      premiumIsTrial = false;
    } else if (eventType === "CANCELLATION" && expirationDate) {
      isPremium = expirationDate.getTime() > Date.now();
    } else if (
      eventType !== "CANCELLATION" &&
      eventType !== "BILLING_ISSUE" &&
      eventType !== "SUBSCRIPTION_PAUSED"
    ) {
      return { accepted: true, duplicate: false };
    }

    await transaction.user.update({
      where: { id: appUserId },
      data: {
        isPremium,
        premiumIsTrial,
        premiumExpiresAt: expirationDate ?? user.premiumExpiresAt,
        premiumProductId: productId,
        premiumStore: store,
        premiumUpdatedAt: eventDate,
      },
    });
    return { accepted: true, duplicate: false };
  });
};

export const isRevenueCatUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";
