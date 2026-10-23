"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Input, Select, Textarea } from "@/components/field";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { cn } from "@/lib/cn";
import { SERVICES } from "@/lib/services";
import { savePost, type PostFormState } from "./actions";
import { Markdown } from "./markdown";
import { slugify } from "./schema";

type Initial = { id?: string; title: string; slug: string; excerpt: string; body: string; service: string | null; status: "draft" | "published" };

const HELP = "## Heading, ### Smaller heading, - list, 1. numbered, > quote, **bold**, *italic*, [link](/pricing). A blank line starts a new paragraph.";

/** The editor: write on the left, see the published page on the right. The address follows the title until edited by hand. */
export function PostForm({ initial }: { initial: Initial }) {
  const [state, action, pending] = useActionState<PostFormState, FormData>(savePost, {});
  useFocusFirstError(state.fieldErrors);
  const v = state.values;
  const [title, setTitle] = useState(v?.title ?? initial.title);
  const [slug, setSlug] = useState(v?.slug ?? initial.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(initial.slug));
  const [excerpt, setExcerpt] = useState(v?.excerpt ?? initial.excerpt);
  const [body, setBody] = useState(v?.body ?? initial.body);
  const status = (v?.status as Initial["status"]) ?? initial.status;

  return (
    <form action={action} noValidate className="grid gap-10 xl:grid-cols-2">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="flex flex-col gap-6">
        {state.error ? <InlineError what={state.error} /> : null}
        <Field label="Title" hint="What someone would search for. Up to 110 characters." error={state.fieldErrors?.title}>
          {(a) => (
            <Input
              {...a}
              name="title"
              value={title}
              maxLength={110}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value));
              }}
            />
          )}
        </Field>
        <Field label="Address" hint={`Shown as /blog/${slug || "…"}. Changing it after publishing breaks links to the old one.`} error={state.fieldErrors?.slug}>
          {(a) => (
            <Input
              {...a}
              name="slug"
              value={slug}
              className="font-mono"
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
            />
          )}
        </Field>
        <Field label="Summary" hint={`The line under the title and in search results. ${excerpt.trim().length} of 50 to 170 characters.`} error={state.fieldErrors?.excerpt}>
          {(a) => <Textarea {...a} name="excerpt" rows={3} maxLength={170} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />}
        </Field>
        <Field label="Service" hint="Adds a call to action for this service at the end of the post." optional>
          {(a) => (
            <Select {...a} name="service" defaultValue={v?.service ?? initial.service ?? ""}>
              <option value="">None</option>
              {SERVICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Post" hint={HELP} error={state.fieldErrors?.body}>
          {(a) => <Textarea {...a} name="body" rows={22} value={body} onChange={(e) => setBody(e.target.value)} className="font-mono text-xs leading-body" />}
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold">Status</legend>
          <div className="grid grid-cols-2 gap-2 sm:w-96">
            <ChoiceTile type="radio" name="status" value="draft" label="Draft" detail="Only admins see it" defaultChecked={status === "draft"} />
            <ChoiceTile type="radio" name="status" value="published" label="Published" detail="Live on the blog" defaultChecked={status === "published"} />
          </div>
        </fieldset>
        <div>
          <Button type="submit" loading={pending}>
            Save
          </Button>
        </div>
      </div>

      <aside aria-label="Preview" className="flex flex-col gap-4 xl:sticky xl:top-24 xl:h-fit">
        <p className="text-xs font-bold text-text-2">Preview</p>
        <article className={cn("flex flex-col gap-4 rounded border border-border p-6", !body.trim() && "text-muted")}>
          <h1 className="text-3xl">{title || "Your title"}</h1>
          {excerpt ? <p className="text-lg text-text-2">{excerpt}</p> : null}
          {body.trim() ? <Markdown source={body} /> : <p>The post appears here as you write.</p>}
        </article>
      </aside>
    </form>
  );
}
