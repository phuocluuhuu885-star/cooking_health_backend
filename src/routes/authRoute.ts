import { Router } from "express";
import {
  changePassword,
  deleteAccount,
  getAvatar,
  getHealthProfileHistory,
  login,
  register,
  updateAvatar,
  updatePersonalInfo,
  updateHealthProfile,
} from "../controllers/authController.js";
import {
  getAllMeals,
  getMealDetailWithServings,
  searchMeals,
} from "../controllers/mealController.js";
import {
  createAdminMeal,
  getAdminMeals,
  setAdminMealPublished,
  updateAdminMeal,
} from "../controllers/adminMealController.js";
import {
  getAdminUsers,
  setAdminUserActive,
} from "../controllers/adminUserController.js";
import {
  getPremiumStatus,
  receiveRevenueCatWebhook,
} from "../controllers/premiumController.js";
import {
  addConsumedMealEntry,
  addScannedConsumedMealEntry,
  completePersonalMeal,
  addMealToPlan,
  deletePlannedMeal,
  getDailyConsumedMeals,
  getConsumptionReport,
  getMealPlan,
  updateMealConsumption,
} from "../controllers/mealPlanController.js";
import {
  addMealToHouseholdPlan,
  completeHouseholdMeal,
  createHousehold,
  createHouseholdInvitation,
  deleteHouseholdPlannedMeal,
  getCurrentHousehold,
  getHouseholdMealPlan,
  joinHousehold,
  leaveHousehold,
  removeHouseholdMember,
  updateHouseholdMealConsumption,
  updateHouseholdMealVoting,
  updateHouseholdMealPollDeadline,
  voteForHouseholdMeal,
} from "../controllers/householdController.js";
import {
  getHouseholdHealthOverview,
  getHouseholdMemberHealth,
  updateHouseholdMemberHealth,
} from "../controllers/householdHealthController.js";
import {
  getHouseholdChatMessages,
  getHouseholdChatUnreadCount,
  markHouseholdChatRead,
} from "../controllers/householdChatController.js";
import {
  getHouseholdNotificationUnreadCount,
  getHouseholdNotifications,
  markAllHouseholdNotificationsRead,
  markHouseholdNotificationRead,
} from "../controllers/householdNotificationController.js";
import {
  registerPushDeviceToken,
  unregisterPushDeviceTokens,
} from "../controllers/pushNotificationController.js";
import { syncCalorieReminderPushes } from "../controllers/calorieReminderController.js";
import {
  getHouseholdShoppingList,
  updateHouseholdShoppingItem,
} from "../controllers/householdShoppingController.js";
import {
  createIncome,
  deleteIncome,
  getIncomes,
  updateIncome,
} from "../controllers/incomeController.js";
import {
  createMealReview,
  getMealReviewSummaries,
  getMealReviews,
} from "../controllers/mealReviewController.js";
import {
  finishWalkingWorkout,
  getActiveWalkingWorkout,
  getWalkingDailySummary,
  getWalkingWorkout,
  getWalkingWorkoutHistory,
  pauseWalkingWorkout,
  resumeWalkingWorkout,
  startWalkingWorkout,
  updateWalkingWorkoutProgress,
} from "../controllers/walkingWorkoutController.js";
import { authenticate, optionalAuthenticate } from "../middlewares/auth.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { getAiMealRecommendations } from "../controllers/aiMealRecommendationController.js";
import { postAiMealChatMessage } from "../controllers/aiMealChatController.js";
import { postAiMealScan } from "../controllers/aiMealScanController.js";
import { saveWeeklyMealPlan } from "../controllers/weeklyMealPlanController.js";
import {
  getFamilyMealRecommendations,
  saveFamilyWeeklyMealPlan,
} from "../controllers/familyWeeklyMealPlanController.js";
import {
  addWaterIntake,
  getWaterIntake,
} from "../controllers/waterIntakeController.js";
import {
  analyzeCommunityMealNutrition,
  createCommunityMeal,
  deleteCommunityMeal,
  getAdminCommunityMeals,
  getCommunityModerationSettings,
  getCommunityMeal,
  getCommunityMealImage,
  getCommunityMealReviews,
  getCommunityMeals,
  moderateAdminCommunityMeal,
  favoriteCommunityMeal,
  updateCommunityModerationSettings,
  unfavoriteCommunityMeal,
  upsertCommunityMealReview,
} from "../controllers/communityMealController.js";
import {
  createAdminHealthProfileOption,
  deleteAdminHealthProfileOption,
  getAdminHealthProfileOptions,
  getPublicHealthProfileOptions,
  setAdminHealthProfileOptionActive,
  updateAdminHealthProfileOption,
} from "../controllers/healthProfileOptionController.js";
import {
  createExpense,
  deleteExpense,
  deleteMealBudget,
  getExpenses,
  getMealBudgets,
  updateExpense,
  upsertMealBudget,
} from "../controllers/expenseController.js";

const router = Router();

router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/config/health-profile-options", getPublicHealthProfileOptions);
router.get("/admin/health-profile-options", authenticate, requireAdmin, getAdminHealthProfileOptions);
router.post("/admin/health-profile-options", authenticate, requireAdmin, createAdminHealthProfileOption);
router.put("/admin/health-profile-options/:id", authenticate, requireAdmin, updateAdminHealthProfileOption);
router.patch("/admin/health-profile-options/:id/active", authenticate, requireAdmin, setAdminHealthProfileOptionActive);
router.delete("/admin/health-profile-options/:id", authenticate, requireAdmin, deleteAdminHealthProfileOption);
router.get("/admin/meals", authenticate, requireAdmin, getAdminMeals);
router.post("/admin/meals", authenticate, requireAdmin, createAdminMeal);
router.put("/admin/meals/:id", authenticate, requireAdmin, updateAdminMeal);
router.patch(
  "/admin/meals/:id/published",
  authenticate,
  requireAdmin,
  setAdminMealPublished,
);
router.get("/admin/users", authenticate, requireAdmin, getAdminUsers);
router.patch(
  "/admin/users/:id/status",
  authenticate,
  requireAdmin,
  setAdminUserActive,
);
router.post("/auth/changePassword", authenticate, changePassword);
router.delete("/auth/account", authenticate, deleteAccount);
router.get("/premium/status", authenticate, getPremiumStatus);
router.post("/premium/revenuecat/webhook", receiveRevenueCatWebhook);
router.put("/auth/profile", authenticate, updatePersonalInfo);
router.put("/auth/profile/avatar", authenticate, updateAvatar);
router.get("/auth/profile/avatar/:userId", getAvatar);
router.get("/meal/getAll", getAllMeals);
router.get("/meal/search", searchMeals);
router.post(
  "/community-meals/analyze-nutrition",
  authenticate,
  analyzeCommunityMealNutrition,
);
router.get("/community-meals", authenticate, getCommunityMeals);
router.post("/community-meals", authenticate, createCommunityMeal);
router.get(
  "/admin/community-meals",
  authenticate,
  requireAdmin,
  getAdminCommunityMeals,
);
router.patch(
  "/admin/community-meals/:id/moderation",
  authenticate,
  requireAdmin,
  moderateAdminCommunityMeal,
);
router.get(
  "/admin/community-meals/moderation-settings",
  authenticate,
  requireAdmin,
  getCommunityModerationSettings,
);
router.put(
  "/admin/community-meals/moderation-settings",
  authenticate,
  requireAdmin,
  updateCommunityModerationSettings,
);
router.put("/community-meals/:id/favorite", authenticate, favoriteCommunityMeal);
router.delete(
  "/community-meals/:id/favorite",
  authenticate,
  unfavoriteCommunityMeal,
);
router.get(
  "/community-meals/:id/reviews",
  authenticate,
  getCommunityMealReviews,
);
router.post(
  "/community-meals/:id/reviews",
  authenticate,
  upsertCommunityMealReview,
);
router.get("/community-meals/:id/image", authenticate, getCommunityMealImage);
router.get("/community-meals/:id", authenticate, getCommunityMeal);
router.delete("/community-meals/:id", authenticate, deleteCommunityMeal);
router.get(
  "/meal/reviews/summary",
  optionalAuthenticate,
  getMealReviewSummaries,
);
router.get("/meal/:id/reviews", optionalAuthenticate, getMealReviews);
router.post("/meal/:id/reviews", authenticate, createMealReview);
router.post("/walking-workouts", authenticate, startWalkingWorkout);
router.get("/walking-workouts/active", authenticate, getActiveWalkingWorkout);
router.get("/walking-workouts/history", authenticate, getWalkingWorkoutHistory);
router.get(
  "/walking-workouts/daily-summary",
  authenticate,
  getWalkingDailySummary,
);
router.get("/walking-workouts/summary", authenticate, getWalkingDailySummary);
router.get("/water-intake", authenticate, getWaterIntake);
router.post("/water-intake", authenticate, addWaterIntake);
router.get("/expenses", authenticate, getExpenses);
router.post("/expenses", authenticate, createExpense);
router.put("/expenses/:id", authenticate, updateExpense);
router.delete("/expenses/:id", authenticate, deleteExpense);
router.get("/incomes", authenticate, getIncomes);
router.post("/incomes", authenticate, createIncome);
router.put("/incomes/:id", authenticate, updateIncome);
router.delete("/incomes/:id", authenticate, deleteIncome);
router.get("/meal-budgets", authenticate, getMealBudgets);
router.put("/meal-budgets", authenticate, upsertMealBudget);
router.delete("/meal-budgets/:mealPeriod", authenticate, deleteMealBudget);
router.put("/walking-workouts/:id/pause", authenticate, pauseWalkingWorkout);
router.put("/walking-workouts/:id/resume", authenticate, resumeWalkingWorkout);
router.post("/walking-workouts/:id/finish", authenticate, finishWalkingWorkout);
router.put("/walking-workouts/:id", authenticate, updateWalkingWorkoutProgress);
router.get("/walking-workouts/:id", authenticate, getWalkingWorkout);
router.get("/meal/:id", getMealDetailWithServings);
router.post("/meal-plan", authenticate, addMealToPlan);
router.post("/meal-plan/complete", authenticate, completePersonalMeal);
router.delete("/meal-plan/:id", authenticate, deletePlannedMeal);
router.get("/meal-plan", authenticate, getMealPlan);
router.get("/meal-plan/consumed", authenticate, getDailyConsumedMeals);
router.post("/meal-plan/consumed", authenticate, addConsumedMealEntry);
router.post(
  "/meal-plan/scanned-consumed",
  authenticate,
  addScannedConsumedMealEntry
);
router.put("/meal-plan/:id/consumption", authenticate, updateMealConsumption);
router.get("/meal-plan/report", authenticate, getConsumptionReport);
router.post("/ai/meal-recommendations", authenticate, getAiMealRecommendations);
router.post("/ai/chat", authenticate, postAiMealChatMessage);
router.post("/ai/meal-scan", authenticate, postAiMealScan);
router.post("/ai/weekly-plan", authenticate, saveWeeklyMealPlan);
router.post(
  "/household/ai/meal-recommendations",
  authenticate,
  getFamilyMealRecommendations,
);
router.post(
  "/household/meal-plan/weekly",
  authenticate,
  saveFamilyWeeklyMealPlan,
);
router.get("/households/current", authenticate, getCurrentHousehold);
router.post("/households", authenticate, createHousehold);
router.post("/households/join", authenticate, joinHousehold);
router.post(
  "/households/:id/invitations",
  authenticate,
  createHouseholdInvitation,
);
router.delete("/households/current/membership", authenticate, leaveHousehold);
router.delete(
  "/households/:id/members/:memberId",
  authenticate,
  removeHouseholdMember,
);
router.get(
  "/households/current/health",
  authenticate,
  getHouseholdHealthOverview,
);
router.get(
  "/households/current/members/:memberId/health",
  authenticate,
  getHouseholdMemberHealth,
);
router.put(
  "/households/current/members/:memberId/health",
  authenticate,
  updateHouseholdMemberHealth,
);
router.get("/household/meal-plan", authenticate, getHouseholdMealPlan);
router.get("/household/chat/messages", authenticate, getHouseholdChatMessages);
router.get(
  "/household/chat/unread-count",
  authenticate,
  getHouseholdChatUnreadCount,
);
router.put("/household/chat/read", authenticate, markHouseholdChatRead);
router.get("/household/notifications", authenticate, getHouseholdNotifications);
router.get(
  "/household/notifications/unread-count",
  authenticate,
  getHouseholdNotificationUnreadCount,
);
router.put(
  "/household/notifications/read-all",
  authenticate,
  markAllHouseholdNotificationsRead,
);
router.put(
  "/household/notifications/:id/read",
  authenticate,
  markHouseholdNotificationRead,
);
router.post("/auth/push-tokens", authenticate, registerPushDeviceToken);
router.delete("/auth/push-tokens", authenticate, unregisterPushDeviceTokens);
router.put("/auth/calorie-reminders", authenticate, syncCalorieReminderPushes);
router.get("/household/shopping-list", authenticate, getHouseholdShoppingList);
router.put(
  "/household/shopping-list/:ingredientKey",
  authenticate,
  updateHouseholdShoppingItem,
);
router.post("/household/meal-plan", authenticate, addMealToHouseholdPlan);
router.put(
  "/household/meal-plan/poll/enabled",
  authenticate,
  updateHouseholdMealVoting,
);
router.put(
  "/household/meal-plan/poll/deadline",
  authenticate,
  updateHouseholdMealPollDeadline,
);
router.put("/household/meal-plan/vote", authenticate, voteForHouseholdMeal);
router.post(
  "/household/meal-plan/complete",
  authenticate,
  completeHouseholdMeal,
);
router.put(
  "/household/meal-plan/:id/consumption",
  authenticate,
  updateHouseholdMealConsumption,
);
router.delete(
  "/household/meal-plan/:id",
  authenticate,
  deleteHouseholdPlannedMeal,
);
router.post("/auth/updateHealth", authenticate, updateHealthProfile);
router.get("/auth/health-history", authenticate, getHealthProfileHistory);

export default router;
