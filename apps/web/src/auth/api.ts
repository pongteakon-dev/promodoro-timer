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

export const LOGGED_OUT = "You were logged out. Log in again.";
const OFFLINE = "Can't reach the server. Check your connection and try again.";
const UNEXPECTED = "Something went wrong on our side. Try again in a moment.";
const REFUSED = "That didn't go through. Try again.";
const USER_CHANGED = "The logged-in account changed. Check the page, then try again.";

const REQUEST_LIMIT = 20_000;
const OTHER_TAB_LIMIT = 10_000;

interface Session {
  userId: string | null | undefined;
  onChange: (user: User | null) => void;
}

export const session: Session = { userId: undefined, onChange: () => {} };

export function describe(error: unknown) {
  if (!(error instanceof ApiError)) {
    console.error(error);
    return UNEXPECTED;
  }
  return error.message || Object.values(error.fields).join(" ") || UNEXPECTED;
}

async function afterOtherTabs<T>(task: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return task();
  let started = false;
  const run = () => {
    started = true;
    return task();
  };
  try {
    const signal = AbortSignal.timeout(OTHER_TAB_LIMIT);
    return await navigator.locks.request("auth", { signal }, run);
  } catch (error) {
    if (started) throw error;
    return task();
  }
}

let lastTurn: Promise<unknown> = Promise.resolve();

function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const turn = lastTurn.then(() => afterOtherTabs(task));
  lastTurn = turn.catch(() => {});
  return turn;
}

function readCookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];
}

function parse(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function send(path: string, init: RequestInit = {}, cancel?: AbortSignal) {
  const limit = new AbortController();
  const stop = () => limit.abort();
  const timer = setTimeout(stop, REQUEST_LIMIT);
  cancel?.addEventListener("abort", stop);
  if (cancel?.aborted) stop();
  try {
    const options: RequestInit = { ...init, cache: "no-store", signal: limit.signal };
    const response = await fetch(`/api/auth/${path}`, options);
    return { response, body: parse(await response.text()) };
  } catch {
    throw new ApiError(OFFLINE, 0);
  } finally {
    clearTimeout(timer);
    cancel?.removeEventListener("abort", stop);
  }
}

type Reply = Awaited<ReturnType<typeof send>>;

function waitMessage(response: Response) {
  const seconds = Number(response.headers.get("Retry-After"));
  if (!seconds) return "Too many attempts. Try again later.";
  const minutes = Math.ceil(seconds / 60);
  return seconds <= 60
    ? `Too many attempts. Try again in ${seconds} seconds.`
    : `Too many attempts. Try again in ${minutes} minutes.`;
}

function toText(errors: unknown): string {
  if (typeof errors === "string") return errors;
  if (!errors || typeof errors !== "object") return "";
  return Object.values(errors).map(toText).filter(Boolean).join(" ");
}

function toError({ response, body }: Reply) {
  const { status } = response;
  if (status === 429) return new ApiError(waitMessage(response), 429);
  if (!body || typeof body !== "object") return new ApiError(UNEXPECTED, status);
  if (Array.isArray(body)) return new ApiError(toText(body) || UNEXPECTED, status);

  const { detail, non_field_errors, code, ...rest } = body;
  const message = toText([detail, non_field_errors]);
  if (detail) return new ApiError(message || UNEXPECTED, status, {}, toText(code));

  const fields: FieldErrors = {};
  for (const [name, errors] of Object.entries({ code, ...rest })) {
    const text = toText(errors);
    if (text) fields[name] = text;
  }
  const empty = !message && Object.keys(fields).length === 0;
  return new ApiError(empty ? UNEXPECTED : message, status, fields);
}

function read<T>(reply: Reply): T {
  const { response, body } = reply;
  if (!response.ok) throw toError(reply);
  if (response.status !== 204 && (!body || typeof body !== "object")) {
    throw new ApiError(UNEXPECTED, response.status);
  }
  return body;
}

async function fetchMe(): Promise<User | null> {
  const reply = await send("me/");
  return reply.response.status === 403 ? null : read<User>(reply);
}

async function checkStillLoggedIn() {
  const me = await fetchMe();
  if (session.userId === undefined || session.userId === (me?.id ?? null)) return;
  session.onChange(me);
  throw new ApiError(USER_CHANGED, 403);
}

export const getMe = () => inTurn(fetchMe);

function write<T>(
  method: "POST" | "DELETE",
  path: string,
  data: object = {},
  cancel?: AbortSignal,
): Promise<T> {
  const askedBy = session.userId;
  const attempt = () =>
    send(
      path,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": readCookie("csrftoken") ?? "",
        },
        body: JSON.stringify(data),
      },
      cancel,
    );

  return inTurn(async () => {
    if (askedBy && askedBy !== session.userId) throw new ApiError(USER_CHANGED, 0);
    if (!readCookie("csrftoken")) await send("csrf/", {}, cancel);
    let reply = await attempt();
    if (reply.response.status === 403) {
      await checkStillLoggedIn();
      await send("csrf/", {}, cancel);
      reply = await attempt();
      if (reply.response.status === 403) throw new ApiError(REFUSED, 403);
    }
    return read<T>(reply);
  });
}

const post = <T = void>(path: string, data?: object, cancel?: AbortSignal) =>
  write<T>("POST", path, data, cancel);

export interface PasswordLink {
  uid: string;
  token: string;
  name?: string;
}

export const signup = (email: string, username: string) => post("signup/", { email, username });
export const login = (email: string, password: string, cancel?: AbortSignal) =>
  post<User>("login/", { email, password }, cancel);
export const logout = () => post("logout/");
export const forgotPassword = (email: string) => post("password/forgot/", { email });
export const setPassword = (link: PasswordLink, password: string, cancel?: AbortSignal) =>
  post<User>("password/set/", { ...link, password }, cancel);
export const openGoogle = (challenge: string) =>
  inTurn(async () => location.assign(`/api/auth/google/start/?client=web&challenge=${challenge}`));
export const googleSignIn = (code: string, verifier: string) =>
  post<User>("google/sign-in/", { code, verifier });
export const googleLink = (code: string, verifier: string) =>
  post("google/link/", { code, verifier });
export const unlinkAccount = (id: string) => write<void>("DELETE", `linked-accounts/${id}/`);
export const chooseUsername = (username: string) => post<User>("username/", { username });
