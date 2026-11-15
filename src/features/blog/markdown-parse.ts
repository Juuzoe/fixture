// Pure: the block structure of a post's Markdown, and which link targets are allowed. Rendered by markdown.tsx.
import { safeNext } from "../auth/schema.ts";

export type Block =
  | { kind: "h2" | "h3" | "p" | "quote"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "hr" };

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      flush();
      // A single # would compete with the page title, so it becomes a section heading too.
      out.push({ kind: heading[1]!.length === 3 ? "h3" : "h2", text: heading[2]! });
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flush();
      out.push({ kind: "hr" });
      continue;
    }
    if (line.startsWith(">")) {
      flush();
      const quote: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) quote.push(lines[i++]!.trim().replace(/^>\s?/, ""));
      i--;
      out.push({ kind: "quote", text: quote.join(" ") });
      continue;
    }
    const bullet = /^[-*]\s+/;
    const numbered = /^\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      flush();
      const kind = bullet.test(line) ? "ul" : "ol";
      const pattern = kind === "ul" ? bullet : numbered;
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i]!.trim())) items.push(lines[i++]!.trim().replace(pattern, ""));
      i--;
      out.push({ kind, items });
      continue;
    }
    para.push(line);
  }
  flush();
  return out;
}

/** Only addresses on this site, https and mailto become links; anything else stays as its words. */
export function safeHref(href: string): string | null {
  // A path on this site by the rule a sign-in's redirect meets: "/\host" and "/..//host" would leave the site.
  if (href.startsWith("/")) return safeNext(href, "") || null;
  if (/^https:\/\/[^\s]+$/i.test(href) || /^mailto:[^\s]+$/i.test(href)) return href;
  return null;
}

