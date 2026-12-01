import { primaryButton, quietButton } from "@mockup/ui";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, googleLink, googleSignIn } from "../api";
import { Actions, Heading, Page } from "../AuthLayout";
import { useAuth } from "../AuthProvider";
import { takeGoogleFlow } from "../google";

const FAILED = "We couldn't complete the request with Google. Please try again.";

export function GoogleCallback() {
  const { setUser, refresh } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState("");
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const finish = async () => {
      const code = new URLSearchParams(location.hash.slice(1)).get("code");
      const flow = takeGoogleFlow();
      history.replaceState(history.state, "", location.pathname);
      setLinking(flow?.mode === "link");
      if (!code || !flow) return setError(FAILED);

      try {
        if (flow.mode === "link") {
          await googleLink(code, flow.verifier);
          await refresh();
          navigate("/account", { replace: true });
        } else {
          setUser(await googleSignIn(code, flow.verifier));
          navigate("/", { replace: true });
        }
      } catch (reason) {
        setError(reason instanceof ApiError && reason.message ? reason.message : FAILED);
      }
    };
    finish();
  }, [navigate, refresh, setUser]);

  if (!error) {
    return (
      <Page>
        <div role="status">
          <Heading title={linking ? "Connecting Google…" : "Logging you in…"} />
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <div role="alert">
        <Heading title={linking ? "Google wasn't connected" : "You're not logged in yet"}>{error}</Heading>
      </div>
      <Actions>
        {linking ? (
          <Link to="/account" className={quietButton}>
            Back to your account
          </Link>
        ) : (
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
