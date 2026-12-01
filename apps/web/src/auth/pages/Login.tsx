import { textLink } from "@mockup/ui";
import { useState } from "react";
import { Link } from "react-router";
import { login } from "../api";
import { Actions, Heading, Page } from "../AuthLayout";
import { useAuth } from "../AuthProvider";
import {
  checkEmail,
  Field,
  FieldGroup,
  FormMessage,
  GoogleButton,
  SubmitButton,
  useSubmit,
} from "../form";
import { startGoogle } from "../google";

export function Login() {
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { form, pending, message, fields, onSubmit, clear } = useSubmit(
    async () => setUser(await login(email.trim(), password)),
    () => ({ email: checkEmail(email), password: password ? "" : "Enter your password." }),
  );

  return (
    <Page action="signup">
      <Heading title="Welcome back" />
      <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage>{message}</FormMessage>
        <FieldGroup>
          <Field
            name="email"
            label="Email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(value) => {
              setEmail(value);
              clear("email");
            }}
            check={checkEmail}
            serverError={fields.email}
          />
          <Field
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              clear("password");
            }}
            serverError={fields.password}
          />
        </FieldGroup>
        <Actions>
          <SubmitButton pending={pending}>Log in</SubmitButton>
          <GoogleButton onClick={() => startGoogle("sign-in")}>Log in with Google</GoogleButton>
        </Actions>
      </form>
      <p className="text-center text-sm">
        <Link to="/forgot-password" className={textLink}>
          Forgot password
        </Link>
      </p>
    </Page>
  );
}
