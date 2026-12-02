import { cornerLink, Frame, quietButton, textLink } from "@mockup/ui";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ApiError, describe, forgotPassword, unlinkAccount, type LinkedAccount } from "../api";
import { useAuth } from "../AuthProvider";
import { GoogleButton } from "../form";
import { startGoogle } from "../google";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-baseline gap-3 px-4 py-3">
      <dt className="w-22 shrink-0 text-[0.9375rem] font-medium">{label}</dt>
      <dd className="min-w-0 flex-1 text-right break-words">{children}</dd>
    </div>
  );
}

function GoogleRow({ account, onUnlink }: { account: LinkedAccount; onUnlink: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);

  const unlink = async () => {
    setPending(true);
    await onUnlink();
    setPending(false);
  };

  return (
    <Row label="Google">
      {account.email}
      <span className="block text-sm text-ink-soft">
        {account.can_sign_in
          ? "You can log in with it."
          : "You can't log in with it, because its email is different from yours."}
      </span>
      {!asking && (
        <button
          type="button"
          onClick={() => setAsking(true)}
          aria-label={`Disconnect ${account.email}`}
          className={`${textLink} mt-1 min-h-11 text-sm`}
        >
          Disconnect
        </button>
      )}
      {asking && (
        <span className="mt-3 block" role="group" aria-label={`Disconnect ${account.email}?`}>
          <span className="block text-sm font-medium">
            {account.can_sign_in
              ? "You'll need your password to log in. If you don't know it, choose Change password first."
              : "You can connect it again later."}
          </span>
          <span className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" autoFocus className={quietButton} onClick={() => setAsking(false)}>
              Keep it
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={unlink}
              className={`${quietButton} text-alarm!`}
            >
              {pending ? "One moment…" : "Disconnect"}
            </button>
          </span>
        </span>
      )}
    </Row>
  );
}

export function Account() {
  const { user, updateUser, refresh, logOut } = useAuth();
  const [note, setNote] = useState("");
  if (!user) return null;
  const google = user.linked_accounts.filter((account) => account.provider === "google");

  const attempt = async (action: () => Promise<void>) => {
    setNote("");
    try {
      await action();
    } catch (error) {
      setNote(describe(error));
    }
  };

  const sendLink = () =>
    attempt(async () => {
      await forgotPassword(user.email);
      setNote(`We sent a link to ${user.email}. It works for 1 hour.`);
    });
  const unlink = (account: LinkedAccount) =>
    attempt(async () => {
      try {
        await unlinkAccount(account.id);
        updateUser(user.id, (current) => ({
          ...current,
          linked_accounts: current.linked_accounts.filter(({ id }) => id !== account.id),
        }));
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) throw error;
        const me = await refresh();
        const gone = me?.id === user.id && !me.linked_accounts.some(({ id }) => id === account.id);
        if (!gone) return setNote(`${account.email} wasn't disconnected. Try again.`);
      }
      setNote(`${account.email} is disconnected.`);
    });

  return (
    <Frame
      action={
        <Link to="/" className={cornerLink}>
          Done
        </Link>
      }
    >
      <div className="flex w-full max-w-md flex-col gap-5">
        <h1 className="title text-center text-[1.75rem]">Account</h1>
        <dl className="divide-y divide-ink/15 rounded-xl border border-ink/55 bg-white/70">
          <Row label="Username">{user.username}</Row>
          <Row label="Email">
            {user.email}
            {!user.email_verified_at && (
              <span className="block text-sm text-ink-soft">
                Not verified. Choosing a new password from our email verifies it.
              </span>
            )}
          </Row>
          {google.map((account) => (
            <GoogleRow key={account.id} account={account} onUnlink={() => unlink(account)} />
          ))}
        </dl>
        {google.length === 0 && (
          <GoogleButton onClick={() => attempt(() => startGoogle("link", user.id))}>
            Connect Google
          </GoogleButton>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={quietButton} onClick={sendLink}>
            {user.email_verified_at ? "Change password" : "Verify email"}
          </button>
          <button type="button" className={quietButton} onClick={() => attempt(logOut)}>
            Log out
          </button>
        </div>
        <p className="min-h-6 text-center text-sm font-medium" role="status">
          {note}
        </p>
      </div>
    </Frame>
  );
}
