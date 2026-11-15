import type { Metadata } from "next";
import { ForgotForm } from "@/features/auth";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Reset your password</h1>
      <p className="mt-2 text-text-2">Enter your email and we send a link to choose a new one.</p>
      <div className="mt-8">
        <ForgotForm />
      </div>
    </main>
  );
}
