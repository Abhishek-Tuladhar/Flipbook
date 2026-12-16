
import crypto from "node:crypto";
import path from "node:path";

import multer from "multer";
import type { Request } from "express";

import { MAX_PDF_SIZE } from "../validators/upload.validator.js";

const uploadDirectory = path.resolve(
  process.cwd(),
  "uploads"
);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const uniqueFilename = `${crypto.randomUUID()}.pdf`;

    callback(null, uniqueFilename);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (
    extension !== ".pdf" ||
    file.mimetype !== "application/pdf"
  ) {
    callback(new Error("Only PDF files are allowed"));
    return;
  }

  callback(null, true);
};

const uploadPdf = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: MAX_PDF_SIZE,
    files: 1,
  },
});

export default uploadPdf;
