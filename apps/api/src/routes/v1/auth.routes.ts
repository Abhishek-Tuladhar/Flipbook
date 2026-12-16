
import { Router, type Router as ExpressRouter } from "express";

import {
  login,
  register,
  changePassword,
} from "../../controllers/v1/auth.controller.js";

import authMiddleware from "../../middleware/auth.middleware.js";
import validateBody from "../../middleware/validate.middleware.js";

import {
  loginUserSchema,
  registerUserSchema,
} from "../../validators/user.validator.js";

import {
  changePasswordSchema,
} from "../../validators/password.validator.js";

const router: ExpressRouter = Router();

// Public authentication routes
router.post("/register", validateBody(registerUserSchema), register);
router.post("/login", validateBody(loginUserSchema), login);

// Protected password management route
router.patch(
  "/change-password",
  authMiddleware,
  validateBody(changePasswordSchema),
  changePassword
);

export default router;
