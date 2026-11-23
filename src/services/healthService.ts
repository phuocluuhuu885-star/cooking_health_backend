import {
  ActivityLevel,
  BmiCategory,
  Gender,
  Goal,
} from "../generated/prisma/client.js";

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

const GOAL_CALORIE_ADJUSTMENT: Record<Goal, number> = {
  LOSE_WEIGHT: -500,
  MAINTAIN: 0,
  GAIN_MUSCLE: 300,
};

const ADOLESCENT_ACTIVITY_FACTOR: Record<
  Gender,
  Record<ActivityLevel, number>
> = {
  MALE: {
    SEDENTARY: 1,
    LIGHT: 1.13,
    MODERATE: 1.26,
    ACTIVE: 1.42,
    VERY_ACTIVE: 1.42,
  },
  FEMALE: {
    SEDENTARY: 1,
    LIGHT: 1.16,
    MODERATE: 1.31,
    ACTIVE: 1.56,
    VERY_ACTIVE: 1.56,
  },
};

export const calculateHealthMetrics = ({
  age,
  gender,
  heightCm,
  weightKg,
  activityLevel,
  goal,
}: {
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
}) => {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const isAdultForBmi = age >= 20;
  const usesAdultEnergyEquation = age >= 19;

  let bmiCategory: BmiCategory | null = null;
  if (isAdultForBmi) {
    if (bmi < 18.5) {
      bmiCategory = BmiCategory.UNDERWEIGHT;
    } else if (bmi < 25) {
      bmiCategory = BmiCategory.NORMAL_WEIGHT;
    } else if (bmi < 30) {
      bmiCategory = BmiCategory.OVERWEIGHT;
    } else if (bmi < 35) {
      bmiCategory = BmiCategory.OBESITY_CLASS_I;
    } else if (bmi < 40) {
      bmiCategory = BmiCategory.OBESITY_CLASS_II;
    } else {
      bmiCategory = BmiCategory.OBESITY_CLASS_III;
    }
  }

  const bmr = usesAdultEnergyEquation
    ? gender === Gender.MALE
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161
    : gender === Gender.MALE
      ? 17.686 * weightKg + 658.2
      : 13.384 * weightKg + 692.6;
  const tdee = usesAdultEnergyEquation
    ? bmr * ACTIVITY_FACTOR[activityLevel]
    : gender === Gender.MALE
      ? 88.5 -
        61.9 * age +
        ADOLESCENT_ACTIVITY_FACTOR[gender][activityLevel] *
          (26.7 * weightKg + 903 * heightM) +
        25
      : 135.3 -
        30.8 * age +
        ADOLESCENT_ACTIVITY_FACTOR[gender][activityLevel] *
          (10 * weightKg + 934 * heightM) +
        25;
  const roundedTdee = Math.round(tdee);
  const dailyCaloriesTarget = usesAdultEnergyEquation
    ? goal === Goal.LOSE_WEIGHT
      ? Math.min(
          roundedTdee,
          Math.max(1000, Math.round(tdee + GOAL_CALORIE_ADJUSTMENT[goal])),
        )
      : Math.round(tdee + GOAL_CALORIE_ADJUSTMENT[goal])
    : roundedTdee;

  const targetProteinG = Math.round((dailyCaloriesTarget * 0.2) / 4 * 10) / 10;
  const targetFatG = Math.round((dailyCaloriesTarget * 0.3) / 9 * 10) / 10;
  const targetCarbsG =
    Math.round(
      ((dailyCaloriesTarget - targetProteinG * 4 - targetFatG * 9) / 4) * 10,
    ) / 10;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCaloriesTarget,
    bmi: Math.round(bmi * 100) / 100,
    bmiCategory,
    healthyWeightMinKg: isAdultForBmi
      ? Math.round(18.5 * heightM * heightM * 10) / 10
      : null,
    healthyWeightMaxKg: isAdultForBmi
      ? Math.round(24.9 * heightM * heightM * 10) / 10
      : null,
    targetProteinG: Math.round(targetProteinG),
    targetCarbsG: Math.round(targetCarbsG),
    targetFatG: Math.round(targetFatG),
  };
};
