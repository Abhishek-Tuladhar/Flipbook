
import { Router, type Router as ExpressRouter } from "express";

import {
  create,
  getAll,
  getOne,
  update,
  remove,
  uploadPdf,
  publish,
  unpublish,
} from "../../controllers/v1/magazine.controller.js";

import authMiddleware from "../../middleware/auth.middleware.js";
import validateBody from "../../middleware/validate.middleware.js";
import uploadPdfMiddleware from "../../middleware/upload.middleware.js";

import {
  getMagazinePage,
} from "../../controllers/v1/magazine-page.controller.js";

import {
  getMagazinePreview,
} from "../../controllers/v1/magazine-preview.controller.js";

import {
  createMagazineSchema,
  updateMagazineSchema,
} from "../../validators/magazine.validator.js";

const router: ExpressRouter = Router();

// All magazine management routes require authentication.
router.use(authMiddleware);

// Create a magazine.
router.post(
  "/",
  validateBody(createMagazineSchema),
  create
);

// Get all magazines belonging to the authenticated user.
router.get("/", getAll);

// Get magazine preview information.
router.get("/:id/preview", getMagazinePreview);

// Get an individual magazine page.
router.get("/:id/pages/:pageNumber", getMagazinePage);

// Upload a PDF to a magazine.
router.post(
  "/:id/upload",
  uploadPdfMiddleware.single("file"),
  uploadPdf
);

// Publish a magazine.
router.post("/:id/publish", publish);

// Unpublish a magazine.
router.post("/:id/unpublish", unpublish);

// Get a single magazine.
router.get("/:id", getOne);

// Update magazine metadata.
router.patch(
  "/:id",
  validateBody(updateMagazineSchema),
  update
);

// Delete a magazine.
router.delete("/:id", remove);

export default router;
