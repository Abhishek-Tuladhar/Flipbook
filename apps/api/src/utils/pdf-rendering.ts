
import fs from "node:fs/promises";
import path from "node:path";

import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

import { AppError } from "./app-error.js";

export interface PdfRenderedPage {
    pageNumber: number;
    imagePath: string;
}

export interface PdfRenderingResult {
    coverImagePath: string;
    pages: PdfRenderedPage[];
}

const PREVIEW_WIDTH = 1200;

const PREVIEW_DIRECTORY = path.resolve(
    process.cwd(),
    "uploads",
    "previews"
);

/**
 * Render PDF pages into PNG images.
 */
export const renderPdfPages = async (
    pdfPath: string
): Promise<PdfRenderingResult> => {
    let loadingTask:
        | ReturnType<typeof getDocument>
        | undefined;

    try {
        await fs.mkdir(PREVIEW_DIRECTORY, {
            recursive: true,
        });

        const pdfBuffer = await fs.readFile(pdfPath);

        loadingTask = getDocument({
            data: new Uint8Array(pdfBuffer),
            useSystemFonts: true,
        });

        const pdf = await loadingTask.promise;

        const pages: PdfRenderedPage[] = [];

        const documentId = path.basename(
            pdfPath,
            path.extname(pdfPath)
        );

        for (
            let pageNumber = 1;
            pageNumber <= pdf.numPages;
            pageNumber++
        ) {
            const page = await pdf.getPage(pageNumber);

            const originalViewport = page.getViewport({
                scale: 1,
            });

            const scale = PREVIEW_WIDTH / originalViewport.width;

            const viewport = page.getViewport({
                scale,
            });

            const width = Math.ceil(viewport.width);
            const height = Math.ceil(viewport.height);

            const canvas = createCanvas(width, height);
            const context = canvas.getContext("2d");

            await page.render({
                canvas: canvas as unknown as HTMLCanvasElement,
                canvasContext:
                    context as unknown as CanvasRenderingContext2D,
                viewport,
            }).promise;

            const imagePath = path.join(
                PREVIEW_DIRECTORY,
                `${documentId}-page-${pageNumber}.png`
            );

            await fs.writeFile(
                imagePath,
                canvas.toBuffer("image/png")
            );

            pages.push({
                pageNumber,
                imagePath,
            });

            page.cleanup();
        }

        return {
            coverImagePath: pages[0].imagePath,
            pages,
        };
    } catch (error) {
        console.error("PDF rendering failed:", error);

        throw new AppError(
            "Unable to generate PDF page previews.",
            400
        );
    } finally {
        if (loadingTask) {
            await loadingTask.destroy();
        }
    }
};
