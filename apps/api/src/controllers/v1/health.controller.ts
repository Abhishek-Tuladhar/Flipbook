
import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";

export const getHealth: RequestHandler = (_req, res) => {
  sendSuccess(res, {
    message: "Flipbook API is running",
    data: {
      timestamp: new Date().toISOString(),
    },
  });
};
