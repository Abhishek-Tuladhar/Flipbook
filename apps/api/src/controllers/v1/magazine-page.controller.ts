import mongoose from "mongoose";
import type { RequestHandler } from "express";

import Magazine from "../../models/magazine.model.js";
import { AppError } from "../../utils/app-error.js";
import { sendSuccess } from "../../utils/api-response.js";

/**
 * Get a specific page of a magazine.
 */
export const getMagazinePage: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const magazineId = req.params.id;
        const pageNumber = Number(req.params.pageNumber);

        const userId = res.locals.auth.userId as string;

        if (!mongoose.isValidObjectId(magazineId)) {
            throw new AppError("Invalid magazine ID", 400);
        }

        if (
            !Number.isInteger(pageNumber) ||
            pageNumber < 1
        ) {
            throw new AppError("Invalid page number", 400);
        }

        const magazine = await Magazine.findOne({
            _id: magazineId,
            owner: userId,
        });

        if (!magazine) {
            throw new AppError("Magazine not found", 404);
        }

        const page = magazine.pages.find(
            (item) => item.pageNumber === pageNumber
        );

        if (!page) {
            throw new AppError("Magazine page not found", 404);
        }

        sendSuccess(res, {
            message: "Magazine page retrieved successfully",
            data: {
                magazineId: magazine._id,
                pageNumber: page.pageNumber,
                imageUrl: page.imageUrl,
                totalPages: magazine.pageCount,
            },
        });
    } catch (error) {
        next(error);
    }
};