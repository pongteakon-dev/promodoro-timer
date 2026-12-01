export interface LinkedAccount {
  id: string;
  provider: string;
  email: string;
  can_sign_in: boolean;
}

export interface User {
  id: string;
  email: string;
  username: string;
  needs_username: boolean;
  email_verified_at: string | null;
  linked_accounts: LinkedAccount[];
}

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: FieldErrors = {},
    public code?: string,
  ) {
    super(message);
  }
}

const OFFLINE = "Can't reach the server. Check your connection and try again.";
const UNEXPECTED = "Something went wrong on our side. Try again in a moment.";

function readCookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];
}

async function send(path: string, init?: RequestInit) {
  try {
    return await fetch(`/api/auth/${path}`, init);
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
}

function waitMessage(response: Response) {
  const seconds = Number(response.headers.get("Retry-After"));
  if (!seconds) return "Too many attempts. Try again later.";
  const minutes = Math.ceil(seconds / 60);
  return seconds <= 60
    ? `Too many attempts. Try again in ${seconds} seconds.`
    : `Too many attempts. Try again in ${minutes} minutes.`;
}

async function toError(response: Response) {
  if (response.status === 429) return new ApiError(waitMessage(response), 429);
  const body = await response.json().catch(() => null);
  if (!body || typeof body !== "object") return new ApiError(UNEXPECTED, response.status);
  if (typeof body.detail === "string") {
    return new ApiError(body.detail, response.status, {}, body.code);
  }
  const fields: FieldErrors = {};
  let message = "";
  for (const [name, errors] of Object.entries(body)) {
    const text = [errors].flat().join(" ");
    if (name === "non_field_errors") message = text;
    else fields[name] = text;
  }
  return new ApiError(message, response.status, fields);
}

export async function getMe(): Promise<User | null> {
  const response = await send("me/");
  if (response.status === 403) return null;
  if (!response.ok) throw await toError(response);
  return response.json();
}

async function write<T>(method: "POST" | "DELETE", path: string, data: object = {}): Promise<T> {
  if (!readCookie("csrftoken")) await send("csrf/");
  const response = await send(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": readCookie("csrftoken") ?? "",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw await toError(response);
  return response.status === 204 ? (undefined as T) : response.json();
}

const post = <T = void>(path: string, data?: object) => write<T>("POST", path, data);

export const signup = (email: string, username: string) => post("signup/", { email, username });
export const login = (email: string, password: string) => post<User>("login/", { email, password });
export const logout = () => post("logout/");
export const forgotPassword = (email: string) => post("password/forgot/", { email });
export const setPassword = (uid: string, token: string, password: string) =>
  post<User>("password/set/", { uid, token, password });
export const googleSignIn = (code: string, verifier: string) =>
  post<User>("google/sign-in/", { code, verifier });
export const googleLink = (code: string, verifier: string) =>
  post("google/link/", { code, verifier });
export const unlinkAccount = (id: string) => write<void>("DELETE", `linked-accounts/${id}/`);
export const chooseUsername = (username: string) => post<User>("username/", { username });
