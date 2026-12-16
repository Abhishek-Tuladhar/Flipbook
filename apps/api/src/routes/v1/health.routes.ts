
import { Router, type Router as ExpressRouter } from "express";

import { getHealth } from "../../controllers/v1/health.controller.js";

const router: ExpressRouter = Router();

router.get("/", getHealth);

export default router;
