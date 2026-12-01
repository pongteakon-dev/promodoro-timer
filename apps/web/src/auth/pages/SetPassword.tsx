import { textLink } from "@mockup/ui";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { setPassword } from "../api";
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

function readLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  return { uid: params.get("uid") ?? "", token: params.get("token") ?? "" };
}

export function SetPassword() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [link] = useState(readLink);
  const [password, setValue] = useState("");
  const { form, pending, message, fields, onSubmit, clear } = useSubmit(async () => {
    const user = await setPassword(link.uid, link.token, password);
    setUser(user);
    navigate("/", { replace: true });
  }, () => ({ password: checkPassword(password) }));

  useEffect(() => {
    history.replaceState(history.state, "", location.pathname);
  }, []);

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
        <FormMessage>{message || fields.uid || fields.token || ""}</FormMessage>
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
