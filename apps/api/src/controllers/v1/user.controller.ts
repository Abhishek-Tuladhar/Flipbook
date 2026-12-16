
import type { RequestHandler } from "express";

import User from "../../models/user.model.js";
import { updateUserProfile } from "../../services/auth.service.js";
import { sendSuccess } from "../../utils/api-response.js";

export const getCurrentUser: RequestHandler = async (_req, res, next) => {
  try {
    const userId = res.locals.auth.userId as string;

    const user = await User.findById(userId);

    if (!user || !user.isActive) {
      res.status(404).json({
        success: false,
        message: "User account not found",
      });
      return;
    }

    sendSuccess(res, {
      message: "User profile retrieved successfully",
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCurrentUser: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = res.locals.auth.userId as string;

    const user = await updateUserProfile(userId, req.body);

    sendSuccess(res, {
      message: "User profile updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
