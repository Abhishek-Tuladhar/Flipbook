import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";

export const getAdminDashboard: RequestHandler = (_req, res) => {
  sendSuccess(res, {
    message: "Admin dashboard accessed successfully",
    data: {
      userId: res.locals.auth.userId,
      role: res.locals.auth.role,
      access: "admin",
    },
  });
};