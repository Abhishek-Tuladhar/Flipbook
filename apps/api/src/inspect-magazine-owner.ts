import mongoose from "mongoose";

import { connectDatabase } from "./config/database.js";
import Magazine from "./models/magazine.model.js";
import User from "./models/user.model.js";

const inspectMagazineOwner = async (): Promise<void> => {
  try {
    await connectDatabase();

    const magazineId = "6b073a30734af0bd1866156b";

    if (!mongoose.isValidObjectId(magazineId)) {
      throw new Error("Invalid magazine ID.");
    }

    const magazine = await Magazine.findById(magazineId)
      .select("title owner status pageCount")
      .lean();

    if (!magazine) {
      console.log("\nMagazine not found.");
      return;
    }

    const owner = await User.findById(magazine.owner)
      .select("name email role isActive")
      .lean();

    console.log("\nMagazine details:");
    console.log({
      id: magazine._id.toString(),
      title: magazine.title,
      status: magazine.status,
      pageCount: magazine.pageCount,
    });

    console.log("\nOwner details:");
    console.log(
      owner
        ? {
            name: owner.name,
            email: owner.email,
            role: owner.role,
            isActive: owner.isActive,
          }
        : "Owner account not found."
    );
  } catch (error) {
    console.error("Failed to inspect magazine:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await inspectMagazineOwner();
