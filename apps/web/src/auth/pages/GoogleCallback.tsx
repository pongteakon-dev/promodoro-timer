import { primaryButton, quietButton } from "@mockup/ui";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, describe, getMe, googleLink, googleSignIn, LOGGED_OUT } from "../api";
import { Actions, Heading, Page } from "../AuthLayout";
import { useAuth } from "../AuthProvider";
import { forgetGoogleFlow, readGoogleFlow } from "../google";

const FAILED = "We couldn't complete the request with Google. Please try again.";

async function checkSameUser(userId?: string) {
  const me = await getMe();
  if (!me) throw new ApiError(LOGGED_OUT, 0);
  if (me.id === userId) return;
  throw new ApiError(
    `You're logged in as ${me.email} now. Log in to the account you want to connect.`,
    0,
  );
}

export function GoogleCallback() {
  const { user, status, setUser, refresh } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);
  const [code] = useState(() => new URLSearchParams(location.hash.slice(1)).get("code"));
  const [flow] = useState(readGoogleFlow);
  const [error, setError] = useState(code && flow ? "" : FAILED);
  const linking = flow?.mode === "link";

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    history.replaceState(history.state, "", location.pathname);
    forgetGoogleFlow();
    if (!code || !flow) return;

    const finish = async () => {
      if (flow.mode === "link") {
        await checkSameUser(flow.userId);
        await googleLink(code, flow.verifier);
        await refresh();
        navigate("/account", { replace: true });
      } else {
        setUser(await googleSignIn(code, flow.verifier));
        navigate("/", { replace: true });
      }
    };
    finish().catch((reason) => setError(describe(reason)));
  }, [code, flow, navigate, refresh, setUser]);

  if (!error) {
    return (
      <Page>
        <div role="status">
          <Heading title={linking ? "Connecting Google…" : "Logging you in…"} />
        </div>
      </Page>
    );
  }

  if (!linking && status === "loading") return <div className="min-h-dvh" aria-busy="true" />;

  const guestTitle = user ? "You're still logged in" : "You're not logged in yet";
  return (
    <Page>
      <div role="alert">
        <Heading title={linking ? "Google wasn't connected" : guestTitle}>{error}</Heading>
      </div>
      <Actions>
        {linking && (
          <Link to="/account" className={quietButton}>
            Back to your account
          </Link>
        )}
        {!linking && user && (
          <Link to="/" className={primaryButton}>
            Back to the app
          </Link>
        )}
        {!linking && !user && (
          <>
            <Link to="/login" className={primaryButton}>
              Back to log in
            </Link>
            <Link to="/forgot-password" className={quietButton}>
              Forgot password
            </Link>
          </>
        )}
      </Actions>
    </Page>
  );
}
