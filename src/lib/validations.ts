import { z } from "zod";
import { ORDER_STAGES } from "./order-utils";

export const pricingItemSchema = z.object({
  category: z.string().trim().min(2, "Category is required").max(60),
  workName: z.string().trim().min(2, "Work name is required").max(80),
  startingPrice: z.coerce
    .number()
    .int("Enter a whole rupee amount")
    .min(50, "Price must be at least ₹50")
    .max(500000, "Price is too large"),
  priceUnit: z.string().trim().min(2, "Unit is required").max(40),
  notes: z.string().trim().max(140).default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

const optionalEmailSchema = z
  .string()
  .trim()
  .max(120)
  .refine(
    (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "Enter a valid email address"
  )
  .transform((val) => val.toLowerCase())
  .default("");

export const inquirySchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone or WhatsApp number"),
  email: optionalEmailSchema,
  workType: z.string().trim().min(2, "Select a work type").max(100),
  neededBy: z.string().trim().max(40).default(""),
  notes: z.string().trim().max(300).default(""),
  referenceImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://res.cloudinary.com/"),
      "Invalid image URL"
    )
    .default(""),
});

const STAGE_KEYS = ORDER_STAGES.map((s) => s.key) as [string, ...string[]];

export const orderSchema = z
  .object({
    orderCode: z
      .string()
      .trim()
      .min(2, "Order / Bill number is required")
      .max(32)
      .transform((val) => val.toUpperCase()),
    customerName: z.string().trim().min(2, "Customer name is required").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone number"),
    customerEmail: optionalEmailSchema,
    workType: z.string().trim().min(2, "Work type is required").max(100),
    stage: z.enum(STAGE_KEYS).default("received"),
    totalAmount: z.coerce
      .number()
      .int("Enter a whole rupee amount")
      .min(0)
      .max(500000),
    advanceAmount: z.coerce
      .number()
      .int("Enter a whole rupee amount")
      .min(0)
      .max(500000),
    dueDate: z.string().trim().max(40).default(""),
    referenceImageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) =>
          val === "" ||
          val.startsWith("https://res.cloudinary.com/") ||
          val.startsWith("/images/"),
        "Invalid image URL"
      )
      .default(""),
    designNotes: z.string().trim().max(300).default(""),
  })
  .refine((data) => data.advanceAmount <= data.totalAmount || data.totalAmount === 0, {
    message: "Advance cannot exceed total amount",
    path: ["advanceAmount"],
  });

export const orderPaymentSchema = z
  .object({
    totalAmount: z.coerce.number().int().min(0).max(500000),
    advanceAmount: z.coerce.number().int().min(0).max(500000),
    dueDate: z.string().trim().max(40).default(""),
    designNotes: z.string().trim().max(300).default(""),
  })
  .refine((data) => data.advanceAmount <= data.totalAmount || data.totalAmount === 0, {
    message: "Advance cannot exceed total amount",
    path: ["advanceAmount"],
  });

export const galleryItemSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(80),
  category: z.string().trim().min(2, "Category is required").max(60),
  imageUrl: z
    .string()
    .trim()
    .url("Please upload a valid image")
    .refine(
      (val) => val.startsWith("https://res.cloudinary.com/"),
      "Image must be uploaded to Cloudinary"
    ),
});

export const reviewSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name is required").max(80),
  garmentType: z.string().trim().min(2, "Garment type is required").max(80),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z.string().trim().min(5, "Review text is required").max(320),
  photoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" || val.startsWith("https://res.cloudinary.com/"),
      "Invalid image URL"
    )
    .default(""),
});

export const designSchema = z.object({
  designCode: z
    .string()
    .trim()
    .min(2, "Design code is required")
    .max(32)
    .transform((val) => val.toUpperCase()),
  title: z.string().trim().min(2, "Design title is required").max(80),
  category: z.string().trim().min(2, "Category is required").max(60),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" || val.startsWith("https://res.cloudinary.com/"),
      "Invalid image URL"
    )
    .default(""),
  threadNotes: z.string().trim().max(300).default(""),
});

export const orderFullUpdateSchema = z
  .object({
    customerName: z.string().trim().min(2, "Customer name is required").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone number"),
    customerEmail: optionalEmailSchema,
    workType: z.string().trim().min(2, "Work type is required").max(100),
    stage: z.enum(STAGE_KEYS),
    totalAmount: z.coerce.number().int().min(0).max(500000),
    advanceAmount: z.coerce.number().int().min(0).max(500000),
    dueDate: z.string().trim().max(40).default(""),
    referenceImageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) =>
          val === "" ||
          val.startsWith("https://res.cloudinary.com/") ||
          val.startsWith("/images/"),
        "Invalid image URL"
      )
      .default(""),
    designNotes: z.string().trim().max(300).default(""),
  })
  .refine(
    (data) => data.advanceAmount <= data.totalAmount || data.totalAmount === 0,
    {
      message: "Advance cannot exceed total amount",
      path: ["advanceAmount"],
    }
  );

export const customerUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,16}$/, "Enter a valid phone number"),
  email: optionalEmailSchema,
  notes: z.string().trim().max(300).default(""),
});
