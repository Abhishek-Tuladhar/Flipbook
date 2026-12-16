
import path from "node:path";
import type { RequestHandler } from "express";

import Magazine from "../../models/magazine.model.js";
import { AppError } from "../../utils/app-error.js";
import { sendSuccess } from "../../utils/api-response.js";

const getSlug = (value: string | string[] | undefined): string => {
    if (
        typeof value !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
    ) {
        throw new AppError("Invalid magazine slug", 400);
    }

    return value;
};

const getPageNumber = (
    value: string | string[] | undefined
): number => {
    if (typeof value !== "string") {
        throw new AppError("Invalid page number", 400);
    }

    const pageNumber = Number(value);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        throw new AppError("Invalid page number", 400);
    }

    return pageNumber;
};

/**
 * Retrieve a published magazine using its public slug.
 * No authentication is required.
 */
export const getPublicMagazine: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const slug = getSlug(req.params.slug);

        const magazine = await Magazine.findOne({
            slug,
            status: "published",
        }).select(
            "title description slug status coverImageUrl pageCount pages publishedAt createdAt updatedAt"
        );

        if (!magazine) {
            throw new AppError("Published magazine not found", 404);
        }

        const pages = [...magazine.pages]
            .sort((a, b) => a.pageNumber - b.pageNumber)
            .map((page) => ({
                pageNumber: page.pageNumber,
                imageUrl: `/api/v1/public/magazines/${magazine.slug}/pages/${page.pageNumber}/image`,
            }));

        sendSuccess(res, {
            message: "Published magazine retrieved successfully",
            data: {
                id: magazine._id,
                title: magazine.title,
                description: magazine.description,
                slug: magazine.slug,
                status: magazine.status,
                coverImageUrl: pages[0]?.imageUrl ?? null,
                pageCount: magazine.pageCount,
                pages,
                publishedAt: magazine.publishedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Retrieve an individual page's public metadata.
 */
export const getPublicMagazinePage: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const slug = getSlug(req.params.slug);
        const pageNumber = getPageNumber(req.params.pageNumber);

        const magazine = await Magazine.findOne({
            slug,
            status: "published",
        }).select("slug pageCount pages");

        if (!magazine) {
            throw new AppError("Published magazine not found", 404);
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
                slug: magazine.slug,
                pageNumber: page.pageNumber,
                imageUrl: `/api/v1/public/magazines/${magazine.slug}/pages/${page.pageNumber}/image`,
                totalPages: magazine.pageCount,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Deliver a page image only when its magazine is published.
 */
export const getPublicMagazinePageImage: RequestHandler = async (
    req,
    res,
    next
) => {
    try {
        const slug = getSlug(req.params.slug);
        const pageNumber = getPageNumber(req.params.pageNumber);

        const magazine = await Magazine.findOne({
            slug,
            status: "published",
        }).select("pages");

        if (!magazine) {
            throw new AppError("Published magazine not found", 404);
        }

        const page = magazine.pages.find(
            (item) => item.pageNumber === pageNumber
        );

        if (!page) {
            throw new AppError("Magazine page not found", 404);
        }

        // Only allow generated PNG files from the previews directory.
        const filename = path.basename(page.imageUrl);

        if (!/^[a-f0-9-]+-page-\d+\.png$/i.test(filename)) {
            throw new AppError("Invalid magazine page image", 400);
        }

        const previewDirectory = path.resolve(
            process.cwd(),
            "uploads",
            "previews"
        );

        const imagePath = path.resolve(
            previewDirectory,
            filename
        );

        if (path.dirname(imagePath) !== previewDirectory) {
            throw new AppError("Invalid magazine page image", 400);
        }

        // Public magazine images must be loadable from the web application.
        res.setHeader("Content-Type", "image/png");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        res.setHeader("Cache-Control", "public, max-age=300");

        res.sendFile(imagePath, (error) => {
            if (error && !res.headersSent) {
                next(
                    new AppError("Magazine page image not found", 404)
                );
            }
        });
    } catch (error) {
        next(error);
    }
};
