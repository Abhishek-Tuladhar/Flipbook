
import type { RequestHandler } from "express";
import { unlink } from "node:fs/promises";

import {
    createMagazine,
    getUserMagazines,
    getMagazineById,
    updateMagazine,
    deleteMagazine,
    uploadMagazinePdf,
    publishMagazine,
    unpublishMagazine,
} from "../../services/magazine.service.js";

import { sendSuccess } from "../../utils/api-response.js";
import { AppError } from "../../utils/app-error.js";

// Safely retrieve and validate the magazine ID from route parameters.
const getMagazineId = (
    req: Parameters<RequestHandler>[0]
): string => {
    const id = req.params.id;

    if (typeof id !== "string") {
        throw new AppError("Invalid magazine ID parameter", 400);
    }

    return id;
};

// Create a magazine.
export const create: RequestHandler = async (req, res, next) => {
    try {
        const userId = res.locals.auth.userId as string;

        const magazine = await createMagazine(userId, req.body);

        sendSuccess(res, {
            message: "Magazine created successfully",
            data: magazine,
            statusCode: 201,
        });
    } catch (error) {
        next(error);
    }
};

// Get all magazines belonging to the authenticated user.
export const getAll: RequestHandler = async (_req, res, next) => {
    try {
        const userId = res.locals.auth.userId as string;

        const magazines = await getUserMagazines(userId);

        sendSuccess(res, {
            message: "Magazines retrieved successfully",
            data: magazines,
        });
    } catch (error) {
        next(error);
    }
};

// Get a single magazine.
export const getOne: RequestHandler = async (req, res, next) => {
    try {
        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        const magazine = await getMagazineById(
            magazineId,
            userId
        );

        sendSuccess(res, {
            message: "Magazine retrieved successfully",
            data: magazine,
        });
    } catch (error) {
        next(error);
    }
};

// Update magazine metadata.
export const update: RequestHandler = async (req, res, next) => {
    try {
        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        const magazine = await updateMagazine(
            magazineId,
            userId,
            req.body
        );

        sendSuccess(res, {
            message: "Magazine updated successfully",
            data: magazine,
        });
    } catch (error) {
        next(error);
    }
};

// Delete a magazine.
export const remove: RequestHandler = async (req, res, next) => {
    try {
        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        await deleteMagazine(magazineId, userId);

        sendSuccess(res, {
            message: "Magazine deleted successfully",
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Upload a PDF to an existing magazine.
 */
export const uploadPdf: RequestHandler = async (
    req,
    res,
    next
) => {
    const file = req.file;

    try {
        if (!file) {
            throw new AppError("Please upload a PDF file", 400);
        }

        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        const magazine = await uploadMagazinePdf(
            magazineId,
            userId,
            file
        );

        sendSuccess(res, {
            message: "PDF uploaded successfully",
            data: magazine,
        });
    } catch (error) {
        // Remove the uploaded PDF if processing or saving fails.
        if (file) {
            await unlink(file.path).catch((cleanupError) => {
                console.error(
                    "Failed to remove uploaded PDF:",
                    cleanupError
                );
            });
        }

        next(error);
    }
};

// Publish a magazine.
export const publish: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        const magazine = await publishMagazine(
            magazineId,
            userId
        );

        sendSuccess(res, {
            message: "Magazine published successfully",
            data: magazine,
        });
    } catch (error) {
        next(error);
    }
};

// Unpublish a magazine.
export const unpublish: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const userId = res.locals.auth.userId as string;
        const magazineId = getMagazineId(req);

        const magazine = await unpublishMagazine(
            magazineId,
            userId
        );

        sendSuccess(res, {
            message: "Magazine unpublished successfully",
            data: magazine,
        });
    } catch (error) {
        next(error);
    }
};
