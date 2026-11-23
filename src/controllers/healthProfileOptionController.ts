import type { Request, Response } from "express";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  HealthProfileOptionCategory,
  Prisma,
  PrismaClient,
} from "../generated/prisma/client.js";
import "dotenv/config";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const CATEGORY_VALUES: Record<HealthProfileOptionCategory, string[]> = {
  GENDER: ["MALE", "FEMALE"],
  ACTIVITY_LEVEL: ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"],
  GOAL: ["LOSE_WEIGHT", "MAINTAIN", "GAIN_MUSCLE"],
};

const getParamId = (value: string | string[] | undefined): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const isCategory = (value: unknown): value is HealthProfileOptionCategory =>
  typeof value === "string" &&
  Object.values(HealthProfileOptionCategory).includes(
    value as HealthProfileOptionCategory,
  );

const readText = (value: unknown, maxLength: number, required = true) => {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (required && !text) return null;
  if (text.length > maxLength) return null;
  return text;
};

const parseOptionInput = (
  body: unknown,
): { data?: { category: HealthProfileOptionCategory; value: string; title: string; description: string | null; sortOrder: number; isActive: boolean }; error?: string } => {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "Dữ liệu cấu hình không hợp lệ." };
  }
  const input = body as Record<string, unknown>;
  if (!isCategory(input.category)) {
    return { error: "Nhóm cấu hình không hợp lệ." };
  }
  const value = readText(input.value, 40);
  const title = readText(input.title, 120);
  const description =
    input.description === undefined || input.description === null || input.description === ""
      ? null
      : readText(input.description, 500, false);
  if (!value || !title) {
    return { error: "Mã cấu hình và tên hiển thị là bắt buộc." };
  }
  if (description === null && input.description !== undefined && input.description !== null && input.description !== "") {
    return { error: "Mô tả không được vượt quá 500 ký tự." };
  }
  if (!CATEGORY_VALUES[input.category].includes(value)) {
    return { error: "Mã này không khớp giá trị hồ sơ sức khỏe được hỗ trợ." };
  }
  const sortOrder =
    typeof input.sortOrder === "number" && Number.isInteger(input.sortOrder)
      ? input.sortOrder
      : 0;
  if (sortOrder < 0 || sortOrder > 1000) {
    return { error: "Thứ tự hiển thị phải từ 0 đến 1000." };
  }
  if (typeof input.isActive !== "boolean") {
    return { error: "Trạng thái hiển thị không hợp lệ." };
  }
  return {
    data: {
      category: input.category,
      value,
      title,
      description,
      sortOrder,
      isActive: input.isActive,
    },
  };
};

export const getPublicHealthProfileOptions = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const rows = await prisma.healthProfileOption.findMany({
      where: { isActive: true },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
    });
    res.json({
      success: true,
      data: {
        genders: rows
          .filter(row => row.category === "GENDER")
          .map(row => ({ value: row.value, title: row.title, description: row.description })),
        activityLevels: rows
          .filter(row => row.category === "ACTIVITY_LEVEL")
          .map(row => ({ value: row.value, title: row.title, description: row.description })),
        goals: rows
          .filter(row => row.category === "GOAL")
          .map(row => ({ value: row.value, title: row.title, description: row.description })),
      },
    });
  } catch (error) {
    console.error("getPublicHealthProfileOptions error:", error);
    res.status(500).json({ success: false, message: "Không thể tải cấu hình hồ sơ sức khỏe." });
  }
};

export const getAdminHealthProfileOptions = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : "";
    const rows = await prisma.healthProfileOption.findMany({
      ...(category && isCategory(category) ? { where: { category } } : {}),
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
    });
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("getAdminHealthProfileOptions error:", error);
    res.status(500).json({ success: false, message: "Không thể tải danh sách cấu hình." });
  }
};

export const createAdminHealthProfileOption = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const parsed = parseOptionInput(req.body);
  if (!parsed.data) {
    res.status(400).json({ success: false, message: parsed.error });
    return;
  }
  try {
    const row = await prisma.healthProfileOption.create({ data: parsed.data });
    res.status(201).json({ success: true, message: "Đã thêm cấu hình.", data: row });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ success: false, message: "Mã cấu hình đã tồn tại trong nhóm này." });
      return;
    }
    console.error("createAdminHealthProfileOption error:", error);
    res.status(500).json({ success: false, message: "Không thể thêm cấu hình." });
  }
};

export const updateAdminHealthProfileOption = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const parsed = parseOptionInput(req.body);
  if (!parsed.data) {
    res.status(400).json({ success: false, message: parsed.error });
    return;
  }
  const id = getParamId(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: "ID cấu hình không hợp lệ." });
    return;
  }
  try {
    const row = await prisma.healthProfileOption.update({
      where: { id },
      data: parsed.data,
    });
    res.json({ success: true, message: "Đã cập nhật cấu hình.", data: row });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ success: false, message: "Mã cấu hình đã tồn tại trong nhóm này." });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ success: false, message: "Không tìm thấy cấu hình." });
      return;
    }
    console.error("updateAdminHealthProfileOption error:", error);
    res.status(500).json({ success: false, message: "Không thể cập nhật cấu hình." });
  }
};

export const setAdminHealthProfileOptionActive = async (
  req: Request,
  res: Response,
): Promise<void> => {
  if (typeof req.body?.isActive !== "boolean") {
    res.status(400).json({ success: false, message: "Trạng thái hiển thị không hợp lệ." });
    return;
  }
  const id = getParamId(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: "ID cấu hình không hợp lệ." });
    return;
  }
  try {
    const row = await prisma.healthProfileOption.update({
      where: { id },
      data: { isActive: req.body.isActive },
    });
    res.json({
      success: true,
      message: req.body.isActive ? "Đã hiển thị cấu hình." : "Đã ẩn cấu hình.",
      data: row,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ success: false, message: "Không tìm thấy cấu hình." });
      return;
    }
    console.error("setAdminHealthProfileOptionActive error:", error);
    res.status(500).json({ success: false, message: "Không thể đổi trạng thái cấu hình." });
  }
};

export const deleteAdminHealthProfileOption = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = getParamId(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: "ID cấu hình không hợp lệ." });
    return;
  }
  try {
    await prisma.healthProfileOption.delete({ where: { id } });
    res.json({ success: true, message: "Đã xóa cấu hình." });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ success: false, message: "Không tìm thấy cấu hình." });
      return;
    }
    console.error("deleteAdminHealthProfileOption error:", error);
    res.status(500).json({ success: false, message: "Không thể xóa cấu hình." });
  }
};
