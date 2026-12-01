import assert from "node:assert/strict";
import test from "node:test";
import {
  parseCommunityMealCaption,
  parseCommunityMealIngredients,
  parseCommunityMealNutrition,
} from "./communityMealService.js";

test("validates and normalizes community meal nutrition", () => {
  const nutrition = parseCommunityMealNutrition({
    caloriesKcal: 420,
    proteinG: 28,
    carbohydratesG: 40,
    fatG: 14,
    fiberG: null,
    confidence: "MEDIUM",
    notes: ["Ước tính từ nguyên liệu được cung cấp."],
  });

  assert.equal(nutrition.caloriesKcal, 420);
  assert.equal(nutrition.confidence, "MEDIUM");
  assert.throws(() =>
    parseCommunityMealNutrition({
      caloriesKcal: -1,
      proteinG: 0,
      carbohydratesG: 0,
      fatG: 0,
      fiberG: null,
      confidence: "HIGH",
      notes: [],
    }),
  );
});

test("trims optional community meal captions and enforces the limit", () => {
  assert.equal(parseCommunityMealCaption(undefined), null);
  assert.equal(
    parseCommunityMealCaption("  Bữa tối hôm nay  "),
    "Bữa tối hôm nay",
  );
  assert.equal(parseCommunityMealCaption("   "), null);
  assert.throws(() => parseCommunityMealCaption("x".repeat(501)));
});

test("trims valid ingredient lines and rejects invalid lists", () => {
  assert.deepEqual(parseCommunityMealIngredients(["  Gạo  ", "Ức gà"]), [
    "Gạo",
    "Ức gà",
  ]);
  assert.equal(parseCommunityMealIngredients([]), null);
  assert.equal(parseCommunityMealIngredients([" "]), null);
});
