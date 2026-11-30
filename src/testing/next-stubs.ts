// What Next gives an action or a route while it answers a request, for tests that run the real ones under Node
// (flow-harness.ts). One request at a time.
import { createRequire } from "node:module";

type Jar = Map<string, string>;
type CurrentRequest = { headers: Headers; jar: Jar; after: Array<() => unknown> };

export const current: CurrentRequest = { headers: new Headers(), jar: new Map(), after: [] };

/** What next/navigation's redirect throws, as far as a test needs it. */
export class Redirected extends Error {
  readonly to: string;
  constructor(to: string) {
    super(`redirect to ${to}`);
    this.to = to;
  }
}

export function redirect(to: string): never {
  throw new Redirected(to);
}
export function notFound(): never {
  throw new Error("not found");
}
export async function headers(): Promise<Headers> {
  return current.headers;
}
export async function cookies() {
  const { jar } = current;
  return {
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  };
}
export async function connection(): Promise<void> {}
export function after(task: () => unknown): void {
  current.after.push(task);
}
export const cache = <T>(fn: T): T => fn;
export function refresh(): void {}
export function updateTag(): void {}
export function revalidateTag(): void {}

// The real request and response, so a route's status, redirect and cookies are Next's own.
const real = createRequire(import.meta.url)("next/server") as typeof import("next/server");
export const NextRequest = real.NextRequest;
export const NextResponse = real.NextResponse;
