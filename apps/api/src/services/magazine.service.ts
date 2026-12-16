
import mongoose from "mongoose";
import type { Express } from "express";
import path from "node:path";

import Magazine from "../models/magazine.model.js";

import { renderPdfPages } from "../utils/pdf-rendering.js";
import { AppError } from "../utils/app-error.js";
import { validatePdfFile } from "../utils/file-validation.js";
import { processPdfFile } from "../utils/pdf-processing.js";

import type {
  CreateMagazineInput,
  UpdateMagazineInput,
} from "../validators/magazine.validator.js";

// Create a magazine.
export const createMagazine = async (
  userId: string,
  input: CreateMagazineInput
) => {
  const magazine = await Magazine.create({
    ...input,
    owner: userId,
  });

  return magazine;
};

// Get all magazines belonging to a user.
export const getUserMagazines = async (userId: string) => {
  const magazines = await Magazine.find({
    owner: userId,
  }).sort({ createdAt: -1 });

  return magazines;
};

// Get a single magazine belonging to a user.
export const getMagazineById = async (
  magazineId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOne({
    _id: magazineId,
    owner: userId,
  });

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  return magazine;
};

// Update magazine metadata.
export const updateMagazine = async (
  magazineId: string,
  userId: string,
  input: UpdateMagazineInput
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOneAndUpdate(
    {
      _id: magazineId,
      owner: userId,
    },
    {
      $set: input,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  return magazine;
};

// Delete a magazine.
export const deleteMagazine = async (
  magazineId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOneAndDelete({
    _id: magazineId,
    owner: userId,
  });

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  return magazine;
};

/**
 * Upload and process a PDF document for an existing magazine.
 */
export const uploadMagazinePdf = async (
  magazineId: string,
  userId: string,
  file: Express.Multer.File
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOne({
    _id: magazineId,
    owner: userId,
  });

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  // Validate the actual PDF file signature.
  await validatePdfFile(file.path);

  // Extract PDF metadata and page count.
  const pdfInfo = await processPdfFile(file.path);

  // Generate cover and individual page previews.
  const renderingResult = await renderPdfPages(file.path);

  // Update magazine information.
  magazine.pdfUrl = `/uploads/${file.filename}`;

  magazine.coverImageUrl = `/uploads/previews/${path.basename(
    renderingResult.coverImagePath
  )}`;

  magazine.pages = renderingResult.pages.map((page) => ({
    pageNumber: page.pageNumber,
    imageUrl: `/uploads/previews/${path.basename(page.imagePath)}`,
  }));

  magazine.pageCount = pdfInfo.pageCount;
  magazine.status = "ready";

  await magazine.save();

  return magazine;
};

// Generate a URL-friendly magazine slug.
const generateMagazineSlug = (title: string): string => {
  return (
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "magazine"
  );
};

// Publish a processed magazine.
export const publishMagazine = async (
  magazineId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOne({
    _id: magazineId,
    owner: userId,
  });

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  // Avoid resetting the original publication date.
  if (magazine.status === "published") {
    return magazine;
  }

  if (magazine.status !== "ready") {
    throw new AppError(
      "Upload and process a PDF before publishing this magazine.",
      400
    );
  }

  if (
    !magazine.pdfUrl ||
    magazine.pageCount < 1 ||
    magazine.pages.length < 1
  ) {
    throw new AppError(
      "Magazine must have a processed PDF before publishing.",
      400
    );
  }

  // Generate a stable slug on the first publication.
  if (!magazine.slug) {
    const baseSlug = generateMagazineSlug(magazine.title);

    const existingMagazine = await Magazine.exists({
      slug: baseSlug,
      _id: { $ne: magazine._id },
    });

    magazine.slug = existingMagazine
      ? `${baseSlug}-${String(magazine._id).slice(-6)}`
      : baseSlug;
  }

  magazine.status = "published";
  magazine.publishedAt = new Date();

  await magazine.save();

  return magazine;
};

// Unpublish a magazine.
export const unpublishMagazine = async (
  magazineId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(magazineId)) {
    throw new AppError("Invalid magazine ID", 400);
  }

  const magazine = await Magazine.findOne({
    _id: magazineId,
    owner: userId,
  });

  if (!magazine) {
    throw new AppError("Magazine not found", 404);
  }

  if (magazine.status !== "published") {
    throw new AppError(
      "This magazine is not currently published.",
      400
    );
  }

  magazine.status = "ready";

  await magazine.save();

  return magazine;
};
