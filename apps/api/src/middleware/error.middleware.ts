
import type { ErrorRequestHandler } from "express";

import { AppError } from "../utils/app-error.js";

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  console.error("API Error:", error);

  const statusCode =
    error instanceof AppError
      ? error.statusCode
      : 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : error.message || "Something went wrong",
  });
};

export default errorHandler;
