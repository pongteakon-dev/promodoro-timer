import { ApiError, openGoogle } from "./api";

export type GoogleMode = "sign-in" | "link";

interface GoogleFlow {
  mode: GoogleMode;
  verifier: string;
  userId?: string;
}

const KEY = "google-flow";
const BLOCKED =
  "Your browser blocked the Google step. Allow site data for this page, or use another browser.";

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

export async function startGoogle(mode: GoogleMode, userId?: string) {
  try {
    const verifier = encode(crypto.getRandomValues(new Uint8Array(48)));
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    sessionStorage.setItem(KEY, JSON.stringify({ mode, verifier, userId }));
    await openGoogle(encode(new Uint8Array(digest)));
  } catch {
    throw new ApiError(BLOCKED, 0);
  }
}

export function readGoogleFlow(): GoogleFlow | null {
  try {
    const flow = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    const known = flow?.mode === "sign-in" || flow?.mode === "link";
    return known && typeof flow.verifier === "string" ? flow : null;
  } catch {
    return null;
  }
}

export function forgetGoogleFlow() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
}
