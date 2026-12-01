export type GoogleMode = "sign-in" | "link";

const KEY = "google-flow";

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

export async function startGoogle(mode: GoogleMode) {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  sessionStorage.setItem(KEY, JSON.stringify({ mode, verifier }));
  const challenge = encode(new Uint8Array(digest));
  location.assign(`/api/auth/google/start/?client=web&challenge=${challenge}`);
}

export function takeGoogleFlow(): { mode: GoogleMode; verifier: string } | null {
  const saved = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return saved ? JSON.parse(saved) : null;
}
