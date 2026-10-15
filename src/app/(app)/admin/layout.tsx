import { Forbidden } from "@/components/feedback";
import { requireUser } from "@/server/auth/session";

/** One role gate for the whole admin tree. A wrong role gets a real forbidden screen, not a redirect. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser("/admin");
  if (user.role !== "admin") return <Forbidden requiredRole="admin" />;
  return <>{children}</>;
}
