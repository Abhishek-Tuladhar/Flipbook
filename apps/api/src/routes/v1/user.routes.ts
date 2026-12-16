
import { Router, type Router as ExpressRouter } from "express";

import {
  getCurrentUser,
  updateCurrentUser,
} from "../../controllers/v1/user.controller.js";

import authMiddleware from "../../middleware/auth.middleware.js";
import validateBody from "../../middleware/validate.middleware.js";

import { updateProfileSchema } from "../../validators/profile.validator.js";

const router: ExpressRouter = Router();

// All user routes require authentication
router.use(authMiddleware);

// Retrieve authenticated user's profile
router.get("/me", getCurrentUser);

// Update authenticated user's profile
router.patch(
  "/me",
  validateBody(updateProfileSchema),
  updateCurrentUser
);

export default router;
