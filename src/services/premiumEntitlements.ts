import { AiUsageFeature } from "../generated/prisma/client.js";

export const AI_DAILY_QUOTAS: Record<
  AiUsageFeature,
  { free: number; premium: number }
> = {
  [AiUsageFeature.AI_RECOMMENDATIONS]: { free: 3, premium: 30 },
  [AiUsageFeature.AI_CHAT]: { free: 5, premium: 100 },
  [AiUsageFeature.AI_SCAN]: { free: 2, premium: 40 },
};

export const getAiDailyLimit = (
  feature: AiUsageFeature,
  isPremium: boolean,
) => AI_DAILY_QUOTAS[feature][isPremium ? "premium" : "free"];

export const getVietnamDateKey = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
};

export const getVietnamDayEnd = (dateKey: string): Date => {
  const dayEnd = new Date(`${dateKey}T00:00:00.000+07:00`);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
  return dayEnd;
};

export const isPremiumActive = (
  isPremium: boolean,
  expiresAt: Date | null,
  now = new Date(),
) => isPremium && (!expiresAt || expiresAt.getTime() > now.getTime());

export const isPremiumAiQuotaActive = (
  isPremium: boolean,
  isTrial: boolean,
  expiresAt: Date | null,
  now = new Date(),
) => isPremiumActive(isPremium, expiresAt, now) && !isTrial;

export const isRevenueCatTrialPeriod = (periodType: unknown) =>
  typeof periodType === "string" && periodType.toUpperCase() === "TRIAL";
