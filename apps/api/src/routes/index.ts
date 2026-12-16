
import { Router, type Router as ExpressRouter } from "express";

import v1Routes from "./v1/index.js";

const router: ExpressRouter = Router();

router.use("/v1", v1Routes);

export default router;
