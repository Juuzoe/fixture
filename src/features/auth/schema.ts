import { z } from "zod";

export const SignInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you signed up with"),
  password: z.string().min(1, "Enter your password").max(256, "That password is too long"),
  next: z.string().optional(),
});

export const SignUpSchema = z
  .object({
    role: z.enum(["household", "cleaner"], { message: "Choose whether you need help at home or you are a pro" }),
    // Letters in any script, spaces, apostrophes, hyphens and dots: a name goes into emails to other people as written.
    name: z
      .string()
      .trim()
      .min(2, "Enter your name")
      .max(80)
      .regex(/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u, "Use letters, spaces, hyphens and apostrophes only"),
    email: z.string().trim().toLowerCase().email("Enter a real email address"),
    phone: z
      .string()
      .trim()
      .min(1, "Enter a phone number, so your pro or household can ring you")
      .regex(/^(\+44\s?|0)\d[\d\s]{8,12}$/, "Enter a UK mobile or landline number"),
    password: z.string().min(8, "8 characters minimum").max(256, "256 characters at most"),
    postcode: z.string().trim().optional(),
  })
  .refine((v) => v.role !== "household" || (v.postcode && v.postcode.length >= 5), {
    message: "Enter your postcode so we can check who covers your district",
    path: ["postcode"],
  });

export const ForgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you signed up with"),
});

export const ResetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "8 characters minimum").max(256, "256 characters at most"),
});

export type SignInInput = z.infer<typeof SignInSchema>;
export type SignUpInput = z.infer<typeof SignUpSchema>;

/**
 * Only paths on this site. A browser drops tabs and newlines from a URL and reads a backslash as a slash, so a path
 * that starts with one slash can still leave the site: slash, tab, slash, host; or slash, backslash, host. The path is
 * refused if it holds a backslash or a control character, then resolved as a browser would and kept only if it is
 * still on this origin. Resolving can itself make a path that starts with two slashes ("/..//host" becomes "//host",
 * which a browser reads as another site), so that result is refused too.
 */
export function safeNext(next: string | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  const HERE = "http://site.invalid";
  let url: URL;
  try {
    url = new URL(next, HERE);
  } catch {
    return fallback;
  }
  if (url.origin !== HERE || url.pathname.startsWith("//")) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Where a new account lands. A household goes back to the pro it was about to book, or to the list it came for, which
 * asks for its windows before showing anyone; a pro goes to the profile it has to fill in before it can be vetted.
 */
export function welcomePath(role: "household" | "cleaner", next?: string): string {
  if (role === "cleaner") return `/account?welcome=1${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const back = next?.startsWith("/find") || next?.startsWith("/pros/") ? safeNext(next, "/find") : "/find";
  return `${back}${back.includes("?") ? "&" : "?"}welcome=1`;
}
