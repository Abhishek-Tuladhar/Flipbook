
import type { Response } from "express";

interface SuccessResponseOptions<T> {
  message: string;
  data?: T;
  statusCode?: number;
}

export const sendSuccess = <T>(
  res: Response,
  {
    message,
    data,
    statusCode = 200,
  }: SuccessResponseOptions<T>
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined && { data }),
  });
};
