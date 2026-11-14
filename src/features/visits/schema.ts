import { z } from "zod";

// What a household types when it changes a visit. Shared by the forms' own limits and the server's parse.
export const MOVE_NOTE_MAX = 200;
export const NO_SHOW_NOTE_MAX = 400;

export const MoveSchema = z.object({
  visitId: z.string().min(1),
  /** The start of the window asked for, exactly as the page offered it. */
  to: z.string().min(1, "Pick a window"),
  note: z.string().trim().max(MOVE_NOTE_MAX, `${MOVE_NOTE_MAX} characters at most`).default(""),
});

export const NoShowSchema = z.object({
  visitId: z.string().min(1),
  note: z.string().trim().max(NO_SHOW_NOTE_MAX, `${NO_SHOW_NOTE_MAX} characters at most`).default(""),
});
