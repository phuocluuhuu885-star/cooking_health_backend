CREATE TYPE "HealthProfileOptionCategory" AS ENUM ('GENDER', 'ACTIVITY_LEVEL', 'GOAL');

CREATE TABLE "HealthProfileOption" (
  "id" TEXT NOT NULL,
  "category" "HealthProfileOptionCategory" NOT NULL,
  "value" VARCHAR(40) NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "description" VARCHAR(500),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HealthProfileOption_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HealthProfileOption_category_value_key" ON "HealthProfileOption"("category", "value");
CREATE INDEX "HealthProfileOption_category_isActive_sortOrder_idx" ON "HealthProfileOption"("category", "isActive", "sortOrder");

INSERT INTO "HealthProfileOption" ("id", "category", "value", "title", "description", "sortOrder", "isActive", "createdAt", "updatedAt") VALUES
('hpo-gender-male', 'GENDER', 'MALE', 'Nam', NULL, 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-gender-female', 'GENDER', 'FEMALE', 'Nữ', NULL, 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-activity-sedentary', 'ACTIVITY_LEVEL', 'SEDENTARY', 'Ít vận động', 'Hầu như không tập luyện', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-activity-light', 'ACTIVITY_LEVEL', 'LIGHT', 'Vận động nhẹ', 'Tập luyện 1–3 ngày/tuần', 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-activity-moderate', 'ACTIVITY_LEVEL', 'MODERATE', 'Vận động vừa', 'Tập luyện 3–5 ngày/tuần', 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-activity-active', 'ACTIVITY_LEVEL', 'ACTIVE', 'Năng động', 'Tập luyện 6–7 ngày/tuần', 4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-activity-very-active', 'ACTIVITY_LEVEL', 'VERY_ACTIVE', 'Rất năng động', 'Vận động cường độ cao mỗi ngày', 5, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-goal-lose-weight', 'GOAL', 'LOSE_WEIGHT', 'Giảm cân', 'Kiểm soát calories để giảm cân', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-goal-maintain', 'GOAL', 'MAINTAIN', 'Duy trì cân nặng', 'Giữ cân nặng hiện tại', 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('hpo-goal-gain-muscle', 'GOAL', 'GAIN_MUSCLE', 'Tăng cơ', 'Ưu tiên phát triển cơ bắp', 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
