import assert from "node:assert/strict";
import test from "node:test";
import { AiUsageFeature } from "../generated/prisma/client.js";
import {
  getAiDailyLimit,
  getVietnamDateKey,
  getVietnamDayEnd,
  isPremiumActive,
  isPremiumAiQuotaActive,
  isRevenueCatTrialPeriod,
} from "./premiumEntitlements.js";

test("provides higher per-feature daily quotas for Premium", () => {
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_RECOMMENDATIONS, false), 3);
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_RECOMMENDATIONS, true), 30);
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_CHAT, false), 5);
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_CHAT, true), 100);
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_SCAN, false), 2);
  assert.equal(getAiDailyLimit(AiUsageFeature.AI_SCAN, true), 40);
});

test("trial entitlements use free AI quotas until a paid period starts", () => {
  const now = new Date("2026-11-30T00:00:00.000Z");
  assert.equal(
    isPremiumAiQuotaActive(true, true, new Date("2026-12-01T00:00:00.000Z"), now),
    false,
  );
  assert.equal(
    isPremiumAiQuotaActive(true, false, new Date("2026-12-01T00:00:00.000Z"), now),
    true,
  );
  assert.equal(
    isPremiumAiQuotaActive(true, false, new Date("2026-11-29T00:00:00.000Z"), now),
    false,
  );
  assert.equal(isRevenueCatTrialPeriod("TRIAL"), true);
  assert.equal(isRevenueCatTrialPeriod("NORMAL"), false);
  assert.equal(isRevenueCatTrialPeriod(undefined), false);
});

test("resets AI quotas at midnight in Vietnam time", () => {
  const nearMidnight = new Date("2026-11-30T16:59:00.000Z");
  assert.equal(getVietnamDateKey(nearMidnight), "2026-11-30");
  assert.equal(
    getVietnamDayEnd("2026-11-30").toISOString(),
    "2026-11-30T17:00:00.000Z",
  );
  assert.equal(
    getVietnamDateKey(new Date("2026-11-30T17:00:00.000Z")),
    "2026-12-01",
  );
});

test("expires Premium based on server-side entitlement expiration", () => {
  const now = new Date("2026-11-30T00:00:00.000Z");
  assert.equal(isPremiumActive(true, null, now), true);
  assert.equal(
    isPremiumActive(true, new Date("2026-12-01T00:00:00.000Z"), now),
    true,
  );
  assert.equal(
    isPremiumActive(true, new Date("2026-11-29T00:00:00.000Z"), now),
    false,
  );
  assert.equal(isPremiumActive(false, null, now), false);
});
