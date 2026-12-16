
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import path from "node:path";

import { env } from "./config/env.js";

import errorHandler from "./middleware/error.middleware.js";
import notFoundHandler from "./middleware/not-found.middleware.js";
import apiRoutes from "./routes/index.js";

const app: Express = express();

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// CORS configuration
app.use(
  cors({
    origin: env.WEB_URL,
    credentials: true,
  })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded PDF files
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"), {
    index: false,
    dotfiles: "deny",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", "inline");
    },
  })
);

// Root endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the Flipbook API",
  });
});

// Versioned API routes
app.use("/api", apiRoutes);

// Global 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;
