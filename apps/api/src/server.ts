
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import app from "./app.js";

const startServer = async (): Promise<void> => {
  // Connect to MongoDB before starting the API
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    console.log(
      `Flipbook API running at http://localhost:${env.PORT}`
    );
  });

  // Handle unexpected server errors
  server.on("error", (error) => {
    console.error("Failed to start Flipbook API:", error);
    process.exit(1);
  });

  // Graceful shutdown
  const shutdown = (signal: string) => {
    console.log(`\n${signal} received. Shutting down API server...`);

    server.close(() => {
      console.log("API server closed successfully.");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

startServer().catch((error) => {
  console.error("Application startup failed:", error);
  process.exit(1);
});
