"use client";

import { useActionState, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { removePhoto, uploadPhoto, type SmallFormState } from "./actions";

/** The pro's photo: pick one, see it in the circle households will see, upload. The server crops and shrinks it. */
export function PhotoForm({ name, src }: { name: string; src?: string }) {
  const [state, action, pending] = useActionState<SmallFormState, FormData>(uploadPhoto, {});
  // The picked file shows in the circle until the next save answers; then the page brings the saved photo's address.
  const [picked, setPicked] = useState<{ url: string; after: SmallFormState }>();
  const preview = picked && picked.after === state ? picked.url : undefined;
  return (
    <section id="photo" aria-labelledby="photo-heading" className="flex scroll-mt-24 flex-col gap-4 rounded border border-border p-6">
      <div className="flex flex-col gap-1">
        <h2 id="photo-heading" className="text-xl">
          Your photo
        </h2>
        <p className="measure text-text-2">A clear photo of your face, on your own. Households see it on your profile and in Find a pro once you are approved.</p>
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <Avatar name={name} src={preview ?? src} size="xl" />
        <div className="flex flex-col gap-3">
          <form action={action} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-bold">{src ? "Choose a new photo" : "Choose a photo"}</span>
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                aria-describedby="photo-hint"
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0];
                  setPicked(f ? { url: URL.createObjectURL(f), after: state } : undefined);
                }}
                className="text-xs file:mr-3 file:h-11 file:cursor-pointer file:rounded-full file:border file:border-border-strong file:bg-surface file:px-4 file:font-bold file:text-text hover:file:bg-surface-2"
              />
              <span id="photo-hint" className="text-xs text-muted">
                JPEG, PNG or WebP, up to 10 MB. We crop it square.
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={pending}>
                Save photo
              </Button>
            </div>
          </form>
          {src && !preview ? (
            <form action={removePhoto}>
              <Button type="submit" variant="ghost" size="sm">
                Remove photo
              </Button>
            </form>
          ) : null}
        </div>
      </div>
      {state.error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {state.error}
        </p>
      ) : null}
      {state.done && !preview ? (
        <p role="status" className="text-xs font-bold text-ok">
          {state.done}
        </p>
      ) : null}
    </section>
  );
}
