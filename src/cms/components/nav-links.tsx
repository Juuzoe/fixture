import Link from "next/link";

/**
 * Below Payload's own collections in the sidebar: the reports, then the operations pages, which are the site's own
 * screens under /admin (vetting, matching, visits, emails). Moving between the two is a full page load.
 */
export function OpsNavLinks() {
  return (
    <>
      <nav className="fx-nav" aria-label="Reports">
        <span className="fx-nav-title">Reports</span>
        <Link href="/admin/audience">Audience</Link>
        <Link href="/admin/dashboard">Numbers and money</Link>
      </nav>
      <nav className="fx-nav" aria-label="Operations">
        <span className="fx-nav-title">Operations</span>
        <Link href="/admin/board">Board</Link>
        <Link href="/admin/pros">Pros and vetting</Link>
        <Link href="/admin/clients">Households</Link>
        <Link href="/admin/introductions">Introductions</Link>
        <Link href="/admin/emails">Emails</Link>
        <Link href="/admin/health">Site health</Link>
        <Link href="/">The site</Link>
      </nav>
    </>
  );
}
