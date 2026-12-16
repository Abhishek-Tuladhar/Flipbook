
import { fileTypeFromFile } from "file-type";

import { AppError } from "./app-error.js";

export const validatePdfFile = async (
  filePath: string
): Promise<void> => {
  const fileType = await fileTypeFromFile(filePath);

  if (!fileType || fileType.mime !== "application/pdf") {
    throw new AppError(
      "Invalid PDF file. Please upload a valid PDF document.",
      400
    );
  }
};
