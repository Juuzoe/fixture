import { z } from "zod";

export const SignInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you signed up with"),
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export const SignUpSchema = z
  .object({
    role: z.enum(["household", "cleaner"], { message: "Choose whether you need a cleaner or you are one" }),
    name: z.string().trim().min(2, "Enter your name").max(80),
    email: z.string().trim().toLowerCase().email("Enter a real email address"),
    phone: z
      .string()
      .trim()
      .regex(/^(\+44\s?|0)\d[\d\s]{8,12}$/, "Enter a UK mobile or landline number")
      .or(z.literal("")),
    password: z.string().min(8, "8 characters minimum"),
    postcode: z.string().trim().optional(),
  })
  .refine((v) => v.role !== "household" || (v.postcode && v.postcode.length >= 5), {
    message: "Enter your postcode so we can check who covers your street",
    path: ["postcode"],
  });

export const ForgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you signed up with"),
});

export const ResetSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(8, "8 characters minimum"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords do not match", path: ["confirm"] });

export type SignInInput= z.infer<typeof SignInSchema>;
export type SignUpInput = z.infer<typeof SignUpSchema>;

/** Only paths on this site, never a protocol or a protocol-relative URL. */
export function safeNext(next: string | undefined, fallback = "/home"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
