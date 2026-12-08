import assert from "node:assert/strict";
import test from "node:test";
import {
  getMealChatIntent,
  isMealChatFollowUp,
  isMealCraftQuestion,
  MEALCRAFT_CHAT_SCOPE_MESSAGE,
} from "./aiMealChatService.js";

test("accepts questions about today's meals and consumed nutrition", () => {
  assert.equal(isMealCraftQuestion("Hôm nay trưa tôi ăn gì?"), true);
  assert.equal(
    isMealCraftQuestion("Tôi đã tiêu thụ bao nhiêu calo hôm nay?"),
    true,
  );
  assert.equal(
    isMealCraftQuestion("Bữa tối còn món nào trong thực đơn?"),
    true,
  );
});

test("accepts MealCraft app help questions", () => {
  for (const question of [
    "Làm sao ghi nhận món đã ăn trong app?",
    "MealCraft có tính bước chân không?",
    "Health&Cook dùng để làm gì?",
    "Làm sao đổi mật khẩu tài khoản?",
    "Gói Premium giá bao nhiêu?",
    "Tại sao tôi không nhận được thông báo từ app?",
    "Làm sao xem báo cáo chi tiêu trong ứng dụng?",
    "Ứng dụng này có những tính năng gì?",
    "App hỗ trợ những gì?",
  ]) {
    assert.equal(isMealCraftQuestion(question), true, question);
  }
});

test("accepts broader food, health, fitness, and conversational questions", () => {
  for (const question of [
    "BMI là gì?",
    "Tôi muốn giảm cân thì bắt đầu từ đâu?",
    "Người bị tiểu đường nên chú ý gì khi ăn?",
    "Uống bao nhiêu nước mỗi ngày?",
    "Đau dạ dày thì nên ăn gì?",
    "Làm sao để ngủ ngon hơn?",
    "Tập thể dục bao lâu mỗi ngày?",
    "Cách nấu ức gà cho đỡ khô?",
    "Tôi không đăng nhập được",
    "App bị lỗi",
    "Tôi muốn tạo tài khoản",
    "Bạn có thể giúp gì?",
    "Tôi có thể hỏi bạn những gì?",
    "hello, cho mình hỏi BMI là gì",
    "Mình đang mệt và khó ngủ",
    "Bạn có thể giải thích chuyện này không?",
  ]) {
    assert.equal(isMealCraftQuestion(question), true, question);
  }
});

test("accepts greetings and polite social messages", () => {
  for (const message of [
    "hello",
    "Hi!",
    "Xin chào bạn",
    "Chào buổi sáng",
    "How are you?",
    "Cảm ơn bạn",
    "Tạm biệt",
  ]) {
    assert.equal(isMealCraftQuestion(message), true, message);
  }
});

test("accepts recommendation follow-ups and uses context to classify intent", () => {
  for (const question of [
    "Chưa đủ, gợi ý thêm đi",
    "Có món nào khác ít calo hơn không?",
    "Thêm món khác cho bữa trưa",
  ]) {
    assert.equal(isMealChatFollowUp(question), true);
    assert.equal(isMealCraftQuestion(question, true), true);
    assert.equal(getMealChatIntent(question, true), "RECOMMENDATION");
  }
  assert.equal(isMealCraftQuestion("Chưa đủ, gợi ý thêm đi"), true);
  assert.equal(
    getMealChatIntent("Có món nào khác ít calo hơn không?"),
    "RECOMMENDATION",
  );
  assert.equal(isMealChatFollowUp("Hello, thời tiết hôm nay thế nào?"), false);
  assert.equal(isMealChatFollowUp("Tôi đã ăn nhiều hơn hôm nay"), false);
  assert.equal(
    isMealCraftQuestion("Chưa đủ, gợi ý thêm đi", false),
    true,
  );
});

test("rejects unrelated questions even when they mention eating", () => {
  assert.equal(
    isMealCraftQuestion("Hôm nay bên Mỹ ông tổng thống ăn gì?"),
    false,
  );
  assert.equal(isMealCraftQuestion("Messi hôm nay ăn gì?"), false);
  assert.equal(isMealCraftQuestion("Thời tiết Hà Nội hôm nay thế nào?"), false);
  assert.equal(isMealCraftQuestion("Viết giúp tôi một đoạn code."), false);
  assert.equal(isMealCraftQuestion("Hello, thời tiết hôm nay thế nào?"), false);
  assert.equal(
    isMealCraftQuestion("App có hiển thị thời tiết không?"),
    true,
  );
  assert.equal(
    isMealCraftQuestion("Thời tiết trong app hôm nay thế nào?"),
    true,
  );
  assert.equal(
    isMealCraftQuestion("MealCraft cho tôi biết Messi hôm nay ăn gì"),
    false,
  );
  assert.match(MEALCRAFT_CHAT_SCOPE_MESSAGE, /Health&Cook/);
});

test("classifies fast database answers separately from recommendations", () => {
  assert.equal(
    getMealChatIntent("Tôi đã tiêu thụ bao nhiêu calo hôm nay?"),
    "INTAKE",
  );
  assert.equal(getMealChatIntent("Hôm nay tôi ăn bao nhiêu đạm?"), "INTAKE");
  assert.equal(getMealChatIntent("Hôm nay trưa tôi ăn gì?"), "RECOMMENDATION");
  assert.equal(
    getMealChatIntent("Bữa trưa hôm nay có món nào trong thực đơn?"),
    "TODAY_MENU",
  );
  assert.equal(
    getMealChatIntent("MealCraft có tính bước chân không?"),
    "GENERAL",
  );
});

test("classifies meal suggestions as recommendations within MealCraft scope", () => {
  for (const question of [
    "Hôm nay ăn gì?",
    "Hôm nay tôi nên ăn gì?",
    "Tôi ăn gì cho bữa trưa?",
    "Gợi ý món ăn tối phù hợp với tôi",
  ]) {
    assert.equal(isMealCraftQuestion(question), true);
    assert.equal(getMealChatIntent(question), "RECOMMENDATION");
  }
});
