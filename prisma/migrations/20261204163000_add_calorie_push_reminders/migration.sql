CREATE TABLE "CalorieReminderPush" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" VARCHAR(10) NOT NULL,
    "mealPeriod" "MealPeriod" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "pushSentAt" TIMESTAMP(3),
    "pushFailedAt" TIMESTAMP(3),
    "pushAttemptCount" INTEGER NOT NULL DEFAULT 0,
    "pushNextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalorieReminderPush_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CalorieReminderPush_userId_dateKey_mealPeriod_key"
ON "CalorieReminderPush"("userId", "dateKey", "mealPeriod");

CREATE INDEX "CalorieReminderPush_delivery_idx"
ON "CalorieReminderPush"("pushSentAt", "pushFailedAt", "pushNextAttemptAt", "scheduledAt");

ALTER TABLE "CalorieReminderPush"
ADD CONSTRAINT "CalorieReminderPush_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
