
import { z } from "zod";

export const MAX_PDF_SIZE = 20 * 1024 * 1024; // 20 MB

export const pdfUploadSchema = z.object({
  originalname: z
    .string()
    .min(1, "PDF filename is required")
    .max(255, "PDF filename is too long")
    .refine(
      (filename) => /\.pdf$/i.test(filename),
      "Only PDF files are allowed"
    ),

  mimetype: z.literal("application/pdf", {
    error: "Only PDF files are allowed",
  }),

  size: z
    .number()
    .positive("PDF file cannot be empty")
    .max(MAX_PDF_SIZE, "PDF cannot exceed 20 MB"),
});

export type PdfUploadInput = z.infer<
  typeof pdfUploadSchema
>;
