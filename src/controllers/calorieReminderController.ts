import type { Request, Response } from "express";
import { MealPeriod, PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { isPushNotificationConfigured } from "../services/pushNotificationService.js";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const getVietnamDateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
};

const isReminderInput = (
  value: unknown,
): value is { mealPeriod: MealPeriod; title: string; body: string } => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const reminder = value as Record<string, unknown>;
  return (
    (reminder.mealPeriod === MealPeriod.BREAKFAST ||
      reminder.mealPeriod === MealPeriod.LUNCH ||
      reminder.mealPeriod === MealPeriod.DINNER) &&
    typeof reminder.title === "string" &&
    reminder.title.trim().length > 0 &&
    reminder.title.length <= 120 &&
    typeof reminder.body === "string" &&
    reminder.body.trim().length > 0 &&
    reminder.body.length <= 500
  );
};

export const syncCalorieReminderPushes = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const userId = req.user?.id;
  const reminders = req.body?.reminders;
  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Phiên đăng nhập không hợp lệ",
    });
    return;
  }
  if (
    !Array.isArray(reminders) ||
    reminders.length > 3 ||
    !reminders.every(isReminderInput) ||
    new Set(reminders.map((reminder) => reminder.mealPeriod)).size !==
      reminders.length
  ) {
    res.status(400).json({
      success: false,
      message: "Danh sách nhắc calo không hợp lệ",
    });
    return;
  }

  const now = new Date();
  const dateKey = getVietnamDateKey(now);
  try {
    const activePeriods: MealPeriod[] = [];
    for (const reminder of reminders) {
      const localTime =
        reminder.mealPeriod === MealPeriod.BREAKFAST
          ? "01:00"
          : reminder.mealPeriod === MealPeriod.LUNCH
            ? "05:30"
            : "12:00";
      const scheduledAt = new Date(`${dateKey}T${localTime}:00.000Z`);
      if (scheduledAt <= now) continue;

      activePeriods.push(reminder.mealPeriod);
      await prisma.calorieReminderPush.upsert({
        where: {
          userId_dateKey_mealPeriod: {
            userId,
            dateKey,
            mealPeriod: reminder.mealPeriod,
          },
        },
        create: {
          userId,
          dateKey,
          mealPeriod: reminder.mealPeriod,
          title: reminder.title.trim(),
          body: reminder.body.trim(),
          scheduledAt,
        },
        update: {
          title: reminder.title.trim(),
          body: reminder.body.trim(),
          scheduledAt,
        },
      });
    }

    await prisma.calorieReminderPush.deleteMany({
      where: {
        userId,
        dateKey,
        pushSentAt: null,
        pushFailedAt: null,
        scheduledAt: { gt: now },
        ...(activePeriods.length > 0
          ? { mealPeriod: { notIn: activePeriods } }
          : {}),
      },
    });

    const hasAndroidToken =
      (await prisma.pushDeviceToken.count({
        where: { userId, platform: "ANDROID" },
      })) > 0;
    res.status(200).json({
      success: true,
      data: {
        pushReady: isPushNotificationConfigured() && hasAndroidToken,
      },
    });
  } catch (error) {
    console.error("Failed to sync calorie reminder pushes", error);
    res.status(500).json({
      success: false,
      message: "Không thể đồng bộ nhắc calo qua thông báo đẩy",
    });
  }
};
