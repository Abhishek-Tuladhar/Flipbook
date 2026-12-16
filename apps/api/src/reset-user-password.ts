import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDatabase } from "./config/database.js";
import User from "./models/user.model.js";

const resetPassword = async (): Promise<void> => {
  try {
    const newPassword = process.env.FLIPBOOK_RESET_PASSWORD;

    if (!newPassword || newPassword.length < 8 || newPassword.length > 128) {
      throw new Error("Password must be between 8 and 128 characters.");
    }

    await connectDatabase();

    const email = "flipbook.test.cacd0c1b@example.com";

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      throw new Error("Target user account was not found.");
    }

    if (!user.isActive) {
      throw new Error("Target user account is inactive.");
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    console.log("\nPassword reset successfully.");
    console.log("Account:", user.email);
    console.log("Existing account and magazine ownership preserved.");
  } catch (error) {
    console.error("Password reset failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await resetPassword();
