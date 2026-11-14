import "server-only";
import { env, isProduction } from "../env";
import { appleEnabled } from "./apple";
import { googleEnabled } from "./google";
import type { Provider } from "./identities";

export type ProviderOption = { id: Provider; name: string; ready: boolean };

/**
 * The sign-in providers to show, in the order they are offered. One that is not set up yet is left out, unless
 * placeholders are on (AUTH_PLACEHOLDERS; on in development by default): then it shows greyed out, so the page can be
 * seen as it will be before the keys exist.
 */
export function signInProviders(): ProviderOption[] {
  const placeholders = env.AUTH_PLACEHOLDERS ? env.AUTH_PLACEHOLDERS === "1" : !isProduction;
  const all: ProviderOption[] = [
    { id: "google", name: "Google", ready: googleEnabled() },
    { id: "apple", name: "Apple", ready: appleEnabled() },
  ];
  return all.filter((p) => p.ready || placeholders);
}
