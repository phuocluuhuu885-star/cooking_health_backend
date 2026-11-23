import assert from "node:assert/strict";
import test from "node:test";
import { ActivityLevel, Gender, Goal } from "../generated/prisma/client.js";
import { calculateHealthMetrics } from "./healthService.js";

test("adult metrics use the standard BMI, Mifflin-St Jeor, and activity estimates", () => {
  const metrics = calculateHealthMetrics({
    age: 30,
    gender: Gender.MALE,
    heightCm: 180,
    weightKg: 80,
    activityLevel: ActivityLevel.MODERATE,
    goal: Goal.MAINTAIN,
  });

  assert.equal(metrics.bmi, 24.69);
  assert.equal(metrics.bmiCategory, "NORMAL_WEIGHT");
  assert.equal(metrics.healthyWeightMinKg, 59.9);
  assert.equal(metrics.healthyWeightMaxKg, 80.7);
  assert.equal(metrics.bmr, 1780);
  assert.equal(metrics.tdee, 2759);
  assert.equal(metrics.dailyCaloriesTarget, 2759);
  assert.equal(metrics.targetProteinG, 138);
  assert.equal(metrics.targetCarbsG, 345);
  assert.equal(metrics.targetFatG, 92);
});

test("adult goal adjustments are bounded by estimated maintenance calories", () => {
  const input = {
    age: 30,
    gender: Gender.MALE,
    heightCm: 180,
    weightKg: 80,
    activityLevel: ActivityLevel.MODERATE,
  };

  assert.equal(
    calculateHealthMetrics({ ...input, goal: Goal.LOSE_WEIGHT })
      .dailyCaloriesTarget,
    2259,
  );
  assert.equal(
    calculateHealthMetrics({ ...input, goal: Goal.GAIN_MUSCLE })
      .dailyCaloriesTarget,
    3059,
  );

  const lowEnergyProfile = calculateHealthMetrics({
    ...input,
    age: 100,
    gender: Gender.FEMALE,
    heightCm: 100,
    weightKg: 25,
    activityLevel: ActivityLevel.SEDENTARY,
    goal: Goal.LOSE_WEIGHT,
  });
  assert.equal(lowEnergyProfile.dailyCaloriesTarget, lowEnergyProfile.tdee);
});

test("adolescent metrics use age-appropriate energy equations without adult BMI categories or goal restrictions", () => {
  const metrics = calculateHealthMetrics({
    age: 16,
    gender: Gender.MALE,
    heightCm: 170,
    weightKg: 60,
    activityLevel: ActivityLevel.MODERATE,
    goal: Goal.LOSE_WEIGHT,
  });

  assert.equal(metrics.bmr, 1719);
  assert.equal(metrics.tdee, 3076);
  assert.equal(metrics.dailyCaloriesTarget, metrics.tdee);
  assert.equal(metrics.bmiCategory, null);
  assert.equal(metrics.healthyWeightMinKg, null);
  assert.equal(metrics.healthyWeightMaxKg, null);
});

test("adolescent energy estimates use the female-specific equation and activity factor", () => {
  const metrics = calculateHealthMetrics({
    age: 15,
    gender: Gender.FEMALE,
    heightCm: 160,
    weightKg: 55,
    activityLevel: ActivityLevel.MODERATE,
    goal: Goal.GAIN_MUSCLE,
  });

  assert.equal(metrics.bmr, 1429);
  assert.equal(metrics.tdee, 2376);
  assert.equal(metrics.dailyCaloriesTarget, metrics.tdee);
});

test("adult BMI categories and healthy-weight ranges start at age 20", () => {
  const metricsAt19 = calculateHealthMetrics({
    age: 19,
    gender: Gender.FEMALE,
    heightCm: 165,
    weightKg: 60,
    activityLevel: ActivityLevel.SEDENTARY,
    goal: Goal.MAINTAIN,
  });
  const metricsAt20 = calculateHealthMetrics({
    age: 20,
    gender: Gender.FEMALE,
    heightCm: 165,
    weightKg: 60,
    activityLevel: ActivityLevel.SEDENTARY,
    goal: Goal.MAINTAIN,
  });

  assert.equal(metricsAt19.bmiCategory, null);
  assert.equal(metricsAt19.healthyWeightMinKg, null);
  assert.equal(metricsAt20.bmiCategory, "NORMAL_WEIGHT");
  assert.equal(metricsAt20.healthyWeightMinKg, 50.4);
});
