import type { Request, Response } from "express";
import {
  getPremiumStatus as loadPremiumStatus,
  isRevenueCatUniqueViolation,
  isValidRevenueCatAuthorization,
  processRevenueCatWebhook,
} from "../services/premiumService.js";

export const getPremiumStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Phiên đăng nhập không hợp lệ.",
    });
    return;
  }

  try {
    const data = await loadPremiumStatus(userId);
    if (!data) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản.",
      });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("GET PREMIUM STATUS ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải trạng thái Premium.",
    });
  }
};

export const receiveRevenueCatWebhook = async (
  req: Request,
  res: Response,
): Promise<void> => {
  if (!isValidRevenueCatAuthorization(req.get("authorization"))) {
    res.status(401).json({
      success: false,
      message: "Webhook authorization không hợp lệ.",
    });
    return;
  }

  try {
    const result = await processRevenueCatWebhook(req.body);
    if (!result.accepted) {
      res.status(400).json({
        success: false,
        message: "RevenueCat webhook không hợp lệ.",
      });
      return;
    }
    res.status(200).json({ success: true });
  } catch (error) {
    if (isRevenueCatUniqueViolation(error)) {
      res.status(200).json({ success: true });
      return;
    }
    console.error("REVENUECAT WEBHOOK ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Không thể xử lý RevenueCat webhook.",
    });
  }
};
