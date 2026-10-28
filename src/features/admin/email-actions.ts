"use server";

import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { flushOutbox } from "@/server/mail/send";

/** The admin sends the waiting emails now instead of at the next ten-minute round. */
export async function sendWaitingEmailsNow(): Promise<void> {
  await requireAuth("admin");
  const r = await flushOutbox();
  redirect(`/admin/emails?flushed=1&sent=${r.sent}&failed=${r.failed}`);
}
