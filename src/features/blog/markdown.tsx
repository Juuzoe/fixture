import Link from "next/link";
import type { ReactNode } from "react";
import { parseMarkdown, safeHref } from "./markdown-parse.ts";

/**
 * The small part of Markdown a guide needs, rendered straight to React elements: no HTML string is ever built, so
 * nothing typed in the editor can inject markup or script. Supported: ## and ### headings, paragraphs, - and 1.
 * lists, > quotes, --- rules, **bold**, *italic*, `code`, and [links](/path or https://...). Anything else is text.
 */
export function Markdown({ source }: { source: string }) {
  return <div className="prose-fixture flex flex-col gap-5">{blocks(source)}</div>;
}

function blocks(source: string): ReactNode[] {
  return parseMarkdown(source).map((b, i) => {
    switch (b.kind) {
      case "h2":
        return (
          <h2 key={i} className="pt-4 text-2xl">
            {inline(b.text)}
          </h2>
        );
      case "h3":
        return (
          <h3 key={i} className="pt-2 text-xl">
            {inline(b.text)}
          </h3>
        );
      case "quote":
        return (
          <blockquote key={i} className="border-l-4 border-accent pl-4 text-lg text-text-2">
            {inline(b.text)}
          </blockquote>
        );
      case "ul":
        return (
          <ul key={i} className="flex list-disc flex-col gap-2 pl-6">
            {b.items.map((t, j) => (
              <li key={j}>{inline(t)}</li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol key={i} className="flex list-decimal flex-col gap-2 pl-6">
            {b.items.map((t, j) => (
              <li key={j}>{inline(t)}</li>
            ))}
          </ol>
        );
      case "hr":
        return <hr key={i} />;
      default:
        return <p key={i}>{inline(b.text)}</p>;
    }
  });
}

const TOKEN = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeHref(link[2]!);
      if (!href) return link[1];
      return href.startsWith("/") ? (
        <Link key={i} href={href}>
          {link[1]}
        </Link>
      ) : (
        <a key={i} href={href} rel="noopener">
          {link[1]}
        </a>
      );
    }
    return part;
  });
}
