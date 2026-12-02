import { quietButton } from "@mockup/ui";
import { useState } from "react";
import { describe, forgotPassword, signup } from "../api";
import { Actions, Heading, Page } from "../AuthLayout";
import {
  checkEmail,
  checkUsername,
  Field,
  FieldGroup,
  FormMessage,
  GoogleButton,
  SubmitButton,
  useSubmit,
} from "../form";
import { startGoogle } from "../google";

function CheckEmail({ email, onBack }: { email: string; onBack: () => void }) {
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  const resend = async () => {
    setPending(true);
    try {
      await forgotPassword(email);
      setNote("Sent again. It can take a minute to arrive.");
    } catch (error) {
      setNote(describe(error));
    }
    setPending(false);
  };

  return (
    <Page action="login">
      <Heading title="Check your email">
        We sent a link to <strong className="break-all text-ink">{email}</strong>. Open it to choose
        your password. It works for 1 hour.
      </Heading>
      <Actions>
        <button type="button" className={quietButton} onClick={resend} disabled={pending}>
          Send it again
        </button>
        <button type="button" className={quietButton} onClick={onBack}>
          Use a different email
        </button>
      </Actions>
      <p className="min-h-6 text-center text-sm" role="status">
        {note}
      </p>
    </Page>
  );
}

export function Signup() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [sent, setSent] = useState(false);
  const { form, pending, message, fields, onSubmit, clear, fail } = useSubmit(
    async () => {
      await signup(email.trim(), username.trim());
      setSent(true);
    },
    () => ({ email: checkEmail(email), username: checkUsername(username.trim()) }),
  );

  if (sent) return <CheckEmail email={email.trim()} onBack={() => setSent(false)} />;

  return (
    <Page action="login">
      <Heading title="Create your account">We'll email you a link to choose a password.</Heading>
      <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage>{message}</FormMessage>
        <FieldGroup>
          <Field
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(value) => {
              setEmail(value);
              clear("email");
            }}
            check={checkEmail}
            serverError={fields.email}
          />
          <Field
            name="username"
            label="Username"
            autoComplete="username"
            value={username}
            onChange={(value) => {
              setUsername(value);
              clear("username");
            }}
            check={checkUsername}
            serverError={fields.username}
          />
        </FieldGroup>
        <Actions>
          <SubmitButton pending={pending}>Create account</SubmitButton>
          <GoogleButton onClick={() => startGoogle("sign-in").catch(fail)}>
            Sign up with Google
          </GoogleButton>
        </Actions>
      </form>
    </Page>
  );
}
