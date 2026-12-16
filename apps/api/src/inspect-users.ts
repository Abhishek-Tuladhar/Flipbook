import mongoose from "mongoose";

import { connectDatabase } from "./config/database.js";
import User from "./models/user.model.js";

const inspectUsers = async (): Promise<void> => {
  try {
    await connectDatabase();

    const users = await User.find()
      .select("name email role isActive createdAt")
      .sort({ createdAt: 1 })
      .lean();

    if (users.length === 0) {
      console.log("\nNo registered users found.");
      return;
    }

    console.log("\nRegistered users:");

    for (const user of users) {
      console.log({
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      });
    }

    console.log(`\nTotal registered users: ${users.length}`);
  } catch (error) {
    console.error("Failed to inspect users:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await inspectUsers();
