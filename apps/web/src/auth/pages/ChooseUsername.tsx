import { cornerLink, Frame } from "@mockup/ui";
import { useState } from "react";
import { Navigate } from "react-router";
import { ApiError, chooseUsername, describe } from "../api";
import { Heading } from "../AuthLayout";
import { useAuth } from "../AuthProvider";
import { checkUsername, Field, FieldGroup, FormMessage, SubmitButton, useSubmit } from "../form";

export function ChooseUsername() {
  const { user, updateUser, refresh, logOut } = useAuth();
  const [username, setUsername] = useState("");
  const [note, setNote] = useState("");
  const { form, pending, message, fields, onSubmit, clear } = useSubmit(
    async () => {
      if (!user) return;
      try {
        const named = await chooseUsername(username.trim());
        updateUser(user.id, () => named);
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== "username_chosen") throw error;
        await refresh();
      }
    },
    () => ({ username: checkUsername(username.trim()) }),
  );

  if (!user?.needs_username) return <Navigate to="/" replace />;

  const leave = async () => {
    setNote("");
    try {
      await logOut();
    } catch (error) {
      setNote(describe(error));
    }
  };

  return (
    <Frame
      action={
        <button type="button" onClick={leave} className={cornerLink}>
          Log out
        </button>
      }
    >
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Heading title="What should we call you?">
          Choose a username for <strong className="break-all text-ink">{user.email}</strong>.
        </Heading>
        <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormMessage>{message || note}</FormMessage>
          <FieldGroup>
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
          <SubmitButton pending={pending}>Continue</SubmitButton>
        </form>
      </div>
    </Frame>
  );
}
