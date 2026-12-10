/**
 * Optional SearchApi.io hotel adapter — prepared, deliberately NOT enabled.
 *
 * Why it stays off: its hotel response shape, its licensing terms for resale
 * inside Yathrao and its per-search cost have not been verified against a real
 * account. The registry never calls this module until both `SEARCHAPI_KEY` is
 * set and `verified` is flipped by a maintainer after that check.
 *
 * The shape below mirrors the SerpApi adapter so the rest of the pipeline does
 * not change when it is switched on.
 */
import { env } from "../../env.js";
import { ProviderError } from "../../lib/http.js";

export const id = "searchapi";
export const label = "SearchApi (Google Hotels)";
export const supportsDetails = true;

/** Set to true only after credentials, terms and responses are verified. */
export const verified = false;

export const configured = () => Boolean(env.searchApiKey) && verified;

export async function search() {
  throw new ProviderError(
    "SearchApi is prepared but not enabled. Its terms and responses are not verified yet.",
    { provider: id, code: "not_verified", retryable: false },
  );
}

export async function details() {
  throw new ProviderError(
    "SearchApi hotel details are prepared but not enabled. Its terms and responses are not verified yet.",
    { provider: id, code: "not_verified", retryable: false },
  );
}
