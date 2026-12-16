
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import User from "../models/user.model.js";

import { AppError } from "../utils/app-error.js";

import type {
  RegisterUserInput,
  LoginUserInput,
} from "../validators/user.validator.js";

import type {
  UpdateProfileInput,
} from "../validators/profile.validator.js";

import type {
  ChangePasswordInput,
} from "../validators/password.validator.js";

const SALT_ROUNDS = 12;

// Generate JWT access token
const generateAccessToken = (userId: string, role: string): string => {
  return jwt.sign(
    {
      sub: userId,
      role,
    },
    env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

// Register a new user
export const registerUser = async (input: RegisterUserInput) => {
  const existingUser = await User.findOne({
    email: input.email,
  });

  if (existingUser) {
    throw new AppError(
      "An account with this email already exists",
      409
    );
  }

  const hashedPassword = await bcrypt.hash(
    input.password,
    SALT_ROUNDS
  );

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
  });

  const accessToken = generateAccessToken(
    user._id.toString(),
    user.role
  );

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
    accessToken,
  };
};

// Authenticate an existing user
export const authenticateUser = async (input: LoginUserInput) => {
  const user = await User.findOne({
    email: input.email,
  }).select("+password");

  if (!user || !user.isActive) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const accessToken = generateAccessToken(
    user._id.toString(),
    user.role
  );

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
    accessToken,
  };
};

// Update authenticated user's profile
export const updateUserProfile = async (
  userId: string,
  input: UpdateProfileInput
) => {
  // Check whether the new email belongs to another user
  if (input.email) {
    const existingUser = await User.findOne({
      email: input.email,
      _id: { $ne: userId },
    });

    if (existingUser) {
      throw new AppError(
        "An account with this email already exists",
        409
      );
    }
  }

  // Update only the fields permitted by the profile validator
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: input,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!user || !user.isActive) {
    throw new AppError("User account not found", 404);
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    updatedAt: user.updatedAt,
  };
};

// Change authenticated user's password
export const changeUserPassword = async (
  userId: string,
  input: ChangePasswordInput
) => {
  const user = await User.findById(userId).select("+password");

  if (!user || !user.isActive) {
    throw new AppError("User account not found", 404);
  }

  // Verify the current password
  const isPasswordValid = await bcrypt.compare(
    input.currentPassword,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError("Current password is incorrect", 401);
  }

  // Hash the new password
  const hashedPassword = await bcrypt.hash(
    input.newPassword,
    SALT_ROUNDS
  );

  // Save the new password
  user.password = hashedPassword;

  await user.save();

  return {
    message: "Password changed successfully",
  };
};
