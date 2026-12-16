import { Router, type Router as ExpressRouter } from "express";

import { getAdminDashboard } from "../../controllers/v1/admin.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";
import authorizeRoles from "../../middleware/role.middleware.js";

const router: ExpressRouter = Router();

// Authentication required
router.use(authMiddleware);

// Admin role required
router.use(authorizeRoles("admin"));

router.get("/dashboard", getAdminDashboard);

export default router;