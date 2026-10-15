import Link from "next/link";
import { Wordmark } from "@/components/tick";

export default function NotFound() {
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-3xl flex-col items-start gap-4 py-16">
      <Wordmark />
      <h1 className="text-3xl">That page does not exist.</h1>
      <p className="measure text-text-2">The link may be old or mistyped. Nothing has been lost.</p>
      <Link href="/" className="font-bold">
        Go to the front page
      </Link>
    </main>
  );
}
