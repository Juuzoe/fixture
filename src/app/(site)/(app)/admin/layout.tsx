import { Forbidden } from "@/components/feedback";
import { requireUser } from "@/server/auth/session";

/**
 * What a wrong role sees: a real forbidden screen, not a redirect. It is not the guard. Each page calls requireAdmin
 * before it reads anything, because a layout does not stop its pages from rendering into the response.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser("/admin");
  if (user.role !== "admin") return <Forbidden requiredRole="admin" />;
  return <>{children}</>;
}
