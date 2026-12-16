
import type { RequestHandler } from "express";

import {
  authenticateUser,
  registerUser,
  changeUserPassword,
} from "../../services/auth.service.js";

import { sendSuccess } from "../../utils/api-response.js";

export const register: RequestHandler = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);

    sendSuccess(res, {
      message: "User registered successfully",
      data: user,
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const user = await authenticateUser(req.body);

    sendSuccess(res, {
      message: "Login successful",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Change authenticated user's password
export const changePassword: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = res.locals.auth.userId as string;

    const result = await changeUserPassword(userId, req.body);

    sendSuccess(res, {
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
