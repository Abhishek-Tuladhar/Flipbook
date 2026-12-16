import mongoose from "mongoose";
import type { RequestHandler } from "express";

import Magazine from "../../models/magazine.model.js";
import { AppError } from "../../utils/app-error.js";
import { sendSuccess } from "../../utils/api-response.js";

/**
 * Get magazine preview information.
 */
export const getMagazinePreview: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const magazineId = req.params.id;
        const userId = res.locals.auth.userId as string;

        if (!mongoose.isValidObjectId(magazineId)) {
            throw new AppError("Invalid magazine ID", 400);
        }

        const magazine = await Magazine.findOne({
            _id: magazineId,
            owner: userId,
        }).select(
            "title description status coverImageUrl pageCount pages createdAt updatedAt"
        );

        if (!magazine) {
            throw new AppError("Magazine not found", 404);
        }

        if (magazine.status !== "ready" && magazine.status !== "published") {
            throw new AppError(
                "Magazine preview is not available yet",
                400
            );
        }

        sendSuccess(res, {
            message: "Magazine preview retrieved successfully",
            data: {
                id: magazine._id,
                title: magazine.title,
                description: magazine.description,
                status: magazine.status,
                coverImageUrl: magazine.coverImageUrl,
                pageCount: magazine.pageCount,
                pages: magazine.pages
                    .sort((a, b) => a.pageNumber - b.pageNumber)
                    .map((page) => ({
                        pageNumber: page.pageNumber,
                        imageUrl: page.imageUrl,
                    })),
                createdAt: magazine.createdAt,
                updatedAt: magazine.updatedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};