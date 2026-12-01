import { quietButton } from "@mockup/ui";
import { useState } from "react";
import { forgotPassword } from "../api";
import { Heading, Page } from "../AuthLayout";
import { checkEmail, Field, FieldGroup, FormMessage, SubmitButton, useSubmit } from "../form";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { form, pending, message, fields, onSubmit, clear } = useSubmit(
    async () => {
      await forgotPassword(email.trim());
      setSent(true);
    },
    () => ({ email: checkEmail(email) }),
  );

  if (sent) {
    return (
      <Page action="login">
        <Heading title="Check your email">
          If <strong className="break-all text-ink">{email.trim()}</strong> has an account, we sent it
          a link to choose a new password. It works for 1 hour.
        </Heading>
        <button type="button" className={quietButton} onClick={() => setSent(false)}>
          Use a different email
        </button>
      </Page>
    );
  }

  return (
    <Page action="login">
      <Heading title="Get a new password">We'll email you a link to choose one.</Heading>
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
        </FieldGroup>
        <SubmitButton pending={pending}>Send link</SubmitButton>
      </form>
    </Page>
  );
}
