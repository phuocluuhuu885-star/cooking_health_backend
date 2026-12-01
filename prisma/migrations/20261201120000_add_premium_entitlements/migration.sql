ALTER TABLE "User"
ADD COLUMN "isPremium" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "premiumIsTrial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "premiumExpiresAt" TIMESTAMP(3),
ADD COLUMN "premiumProductId" TEXT,
ADD COLUMN "premiumStore" TEXT,
ADD COLUMN "premiumUpdatedAt" TIMESTAMP(3);

CREATE TYPE "AiUsageFeature" AS ENUM (
    'AI_RECOMMENDATIONS',
    'AI_CHAT',
    'AI_SCAN'
);

CREATE TABLE "AiUsageCounter" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" VARCHAR(10) NOT NULL,
    "feature" "AiUsageFeature" NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiUsageCounter_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AiUsageCounter_userId_dateKey_feature_key"
ON "AiUsageCounter"("userId", "dateKey", "feature");
CREATE INDEX "AiUsageCounter_userId_dateKey_idx"
ON "AiUsageCounter"("userId", "dateKey");

ALTER TABLE "AiUsageCounter"
ADD CONSTRAINT "AiUsageCounter_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "RevenueCatWebhookEvent" (
    "id" TEXT NOT NULL,
    "eventType" VARCHAR(40) NOT NULL,
    "appUserId" TEXT,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevenueCatWebhookEvent_pkey" PRIMARY KEY ("id")
);
