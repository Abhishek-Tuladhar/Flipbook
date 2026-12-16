
import { Router, type Router as ExpressRouter } from "express";

import adminRoutes from "./admin.routes.js";
import authRoutes from "./auth.routes.js";
import healthRoutes from "./health.routes.js";
import userRoutes from "./user.routes.js";
import magazineRoutes from "./magazine.routes.js";
import publicMagazineRoutes from "./public-magazine.routes.js";

const router: ExpressRouter = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/admin", adminRoutes);

// Public magazine reader routes.
// No authentication required.
router.use("/public/magazines", publicMagazineRoutes);

// Private magazine management routes.
router.use("/magazines", magazineRoutes);

export default router;
