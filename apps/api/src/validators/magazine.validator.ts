
import { z } from "zod";

export const createMagazineSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Magazine title must be at least 2 characters")
    .max(200, "Magazine title cannot exceed 200 characters"),

  description: z
    .string()
    .trim()
    .max(2000, "Description cannot exceed 2000 characters")
    .optional(),
});

export const updateMagazineSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Magazine title must be at least 2 characters")
      .max(200, "Magazine title cannot exceed 200 characters")
      .optional(),

    description: z
      .string()
      .trim()
      .max(2000, "Description cannot exceed 2000 characters")
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required",
    }
  );

export type CreateMagazineInput = z.infer<
  typeof createMagazineSchema
>;

export type UpdateMagazineInput = z.infer<
  typeof updateMagazineSchema
>;
