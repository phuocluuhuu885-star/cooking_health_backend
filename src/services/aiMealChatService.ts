const normalizeMealChatQuestion = (question: string): string =>
  question
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^\p{L}\p{N}\s&'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const APP_SCOPE_TERMS = [
  "mealcraft",
  "health&cook",
  "ung dung",
  "app",
  "tai khoan",
  "ho so",
  "thu vien mon",
  "gia dinh",
  "binh chon",
  "ghi nhan",
  "premium",
  "dang nhap",
  "dang ky",
  "dang xuat",
  "mat khau",
  "thong bao",
  "cai dat",
  "man hinh",
  "tinh nang",
  "chuc nang",
  "bao cao",
  "chi tieu",
  "cong dong",
  "yeu thich",
  "quang cao",
  "nang cap",
];

const CLEAR_OFF_TOPIC_PATTERNS = [
  /\b(?:tong thong|president|chinh tri|bau cu|thu tuong|chien tranh)\b/,
  /\b(?:messi|taylor swift|elon musk|nguoi noi tieng|ca si|dien vien)\b/,
  /\b(?:code|lap trinh|debug|programming|developer|viet truyen|poem|poetry)\b/,
  /\b(?:chung khoan|crypto|bitcoin|co phieu)\b/,
  /\b(?:thoi tiet|du bao thoi tiet)\b/,
  /\b(?:bong da|ty so|lich thi dau)\b/,
];

const isFriendlyConversation = (normalizedQuestion: string): boolean =>
  /^(?:hi|hello|hey|alo|chao(?: ban)?|xin chao(?: ban)?|chao buoi (?:sang|trua|toi)|good (?:morning|afternoon|evening)|how are you(?: doing)?|ban khoe khong|cam on(?: ban)?|thanks|thank you|tam biet|bye)[.!?,\s]*$/i.test(
    normalizedQuestion,
  );

const containsAnyTerm = (
  normalizedQuestion: string,
  terms: readonly string[],
): boolean => {
  const paddedQuestion = ` ${normalizedQuestion} `;
  return terms.some((term) => paddedQuestion.includes(` ${term} `));
};

export type MealChatIntent =
  "INTAKE" | "TODAY_MENU" | "RECOMMENDATION" | "GENERAL";

export const isMealChatFollowUp = (question: string): boolean =>
  /\b(?:more (?:meals?|food|options?|suggestions?)|another (?:meal|option)|different (?:meal|option)|what else|not enough)\b|chua du|chua phu hop|goi y them|de xuat them|them mon|mon khac|mon nao nua|con mon nao|con lua chon nao|doi mon|it calo hon|nhieu calo hon/.test(
    normalizeMealChatQuestion(question),
  );

export const getMealChatIntent = (
  question: string,
  hasRecommendationContext = false,
): MealChatIntent => {
  const normalized = normalizeMealChatQuestion(question);
  if (hasRecommendationContext && isMealChatFollowUp(normalized)) {
    return "RECOMMENDATION";
  }
  if (
    /da (an|tieu thu|ghi nhan)|da nap|luong calo|bao nhieu calo|bao nhieu kcal/.test(
      normalized,
    ) ||
    (/(bao nhieu|tong|da an|da nap)/.test(normalized) &&
      /(calo|kcal|dam|protein|tinh bot|chat beo|dinh duong)/.test(normalized))
  ) {
    return "INTAKE";
  }
  if (
    /nen an|goi y|de xuat|mon nao phu hop|mon nao khac|them mon|lua chon khac|it calo hon|nhieu calo hon|an gi|nen chon/.test(
      normalized,
    )
  ) {
    return "RECOMMENDATION";
  }
  if (
    /thuc don|da len ke hoach|da len lich|da chon mon|co mon nao/.test(
      normalized,
    )
  ) {
    return "TODAY_MENU";
  }
  return "GENERAL";
};

export const isMealCraftQuestion = (
  question: string,
  hasRecommendationContext = false,
): boolean => {
  const normalized = normalizeMealChatQuestion(question);
  if (!normalized || isFriendlyConversation(normalized)) {
    return true;
  }
  if (
    hasRecommendationContext &&
    isMealChatFollowUp(normalized)
  ) {
    return true;
  }

  const mentionsAppScope = containsAnyTerm(normalized, APP_SCOPE_TERMS);
  const isClearlyOffTopic = CLEAR_OFF_TOPIC_PATTERNS.some((pattern) =>
    pattern.test(normalized),
  );
  const asksAboutWeatherFeature =
    /\b(?:thoi tiet|du bao thoi tiet)\b/.test(normalized) &&
    mentionsAppScope;
  if (isClearlyOffTopic && !asksAboutWeatherFeature) {
    return false;
  }
  return true;
};

export const MEALCRAFT_CHAT_SCOPE_MESSAGE =
  "Mình tập trung hỗ trợ về món ăn, dinh dưỡng, sức khỏe, vận động và cách sử dụng Health&Cook. Nếu câu hỏi của bạn liên quan các nội dung này nhưng mình chưa nhận ra, hãy nói rõ thêm một chút nhé.";
