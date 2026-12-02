import { textLink } from "@mockup/ui";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { setPassword, type PasswordLink } from "../api";
import { Heading, Page } from "../AuthLayout";
import { useAuth } from "../AuthProvider";
import {
  checkPassword,
  Field,
  FieldGroup,
  FormMessage,
  PASSWORD_LENGTH,
  SubmitButton,
  useSubmit,
} from "../form";

function readLink(hash: string): PasswordLink {
  const params = new URLSearchParams(hash.slice(1));
  const name = params.get("name");
  return {
    uid: params.get("uid") ?? "",
    token: params.get("token") ?? "",
    ...(name && { name }),
  };
}

export function SetPassword() {
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const [link, setLink] = useState(() => readLink(hash));

  useEffect(() => {
    if (!hash) return;
    setLink(readLink(hash));
    navigate(pathname, { replace: true });
  }, [hash, pathname, navigate]);

  if (!link.uid || !link.token) {
    return (
      <Page>
        <Heading title="This link is incomplete">
          Open the link from your email again, or ask for a new one.
        </Heading>
        <p className="text-center text-sm">
          <Link to="/forgot-password" className={textLink}>
            Send a new link
          </Link>
        </p>
      </Page>
    );
  }

  return <PasswordForm key={JSON.stringify(link)} link={link} />;
}

function PasswordForm({ link }: { link: PasswordLink }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setValue] = useState("");
  const { form, pending, message, fields, onSubmit, clear } = useSubmit(
    async (cancel) => {
      setUser(await setPassword(link, password, cancel));
      navigate("/", { replace: true });
    },
    () => ({ password: checkPassword(password) }),
  );

  const missing = PASSWORD_LENGTH - password.length;
  return (
    <Page>
      <Heading title="Choose your password">A few unrelated words work well.</Heading>
      <form
        ref={form}
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormMessage>{message}</FormMessage>
        <FieldGroup>
          <Field
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(value) => {
              setValue(value);
              clear("password");
            }}
            check={checkPassword}
            serverError={fields.password}
            hint={missing > 0 ? `${missing} more to go.` : "Long enough."}
          />
        </FieldGroup>
        <SubmitButton pending={pending}>
          Save password
        </SubmitButton>
      </form>
      <p className="text-center text-sm">
        <Link to="/forgot-password" className={textLink}>
          Send a new link
        </Link>
      </p>
    </Page>
  );
}
