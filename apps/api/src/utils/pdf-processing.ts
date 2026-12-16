
import fs from "node:fs/promises";

import { PDFDocument } from "pdf-lib";

import { AppError } from "./app-error.js";

/**
 * Extract basic information from an uploaded PDF.
 */
export interface PdfProcessingResult {
  pageCount: number;
  title?: string;
}

/**
 * Validate and inspect a PDF document.
 */
export const processPdfFile = async (
  filePath: string
): Promise<PdfProcessingResult> => {
  try {
    const fileBuffer = await fs.readFile(filePath);

    const pdfDocument = await PDFDocument.load(fileBuffer, {
      ignoreEncryption: false,
    });

    const pageCount = pdfDocument.getPageCount();

    if (pageCount < 1) {
      throw new AppError(
        "PDF document must contain at least one page.",
        400
      );
    }

    const metadata = pdfDocument.getTitle();

    return {
      pageCount,
      ...(metadata && { title: metadata }),
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Unable to process PDF. Please upload a valid, unencrypted PDF document.",
      400
    );
  }
};
