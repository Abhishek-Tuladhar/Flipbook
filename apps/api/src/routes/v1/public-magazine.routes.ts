
import { Router, type Router as ExpressRouter } from "express";

import {
    getPublicMagazine,
    getPublicMagazinePage,
    getPublicMagazinePageImage,
} from "../../controllers/v1/public-magazine.controller.js";

const router: ExpressRouter = Router();

// Retrieve a published magazine.
router.get("/:slug", getPublicMagazine);

// Retrieve individual page metadata.
router.get(
    "/:slug/pages/:pageNumber",
    getPublicMagazinePage
);

// Retrieve an individual page image.
router.get(
    "/:slug/pages/:pageNumber/image",
    getPublicMagazinePageImage
);

export default router;
