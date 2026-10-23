-- The blog: guides written and published by the admin from /admin/blog, for households and pros searching for help.
CREATE TABLE posts (
  id           TEXT PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  -- Shown under the title and used as the search result description.
  excerpt      TEXT NOT NULL DEFAULT '',
  -- Markdown, rendered by src/features/blog/markdown.tsx without raw HTML.
  body         TEXT NOT NULL DEFAULT '',
  -- The service the post is about, for its call to action and internal links. Optional.
  service      TEXT,
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  author_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  published_at TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX posts_by_status ON posts(status, published_at);
