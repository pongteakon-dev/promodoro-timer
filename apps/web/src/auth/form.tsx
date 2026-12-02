import { cornerLink, primaryButton, quietButton } from "@mockup/ui";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, describe, type FieldErrors } from "./api";

interface FieldProps {
  name: string;
  label: string;
  type?: "email" | "text" | "password";
  value: string;
  onChange: (value: string) => void;
  check?: (value: string) => string;
  serverError?: string;
  hint?: ReactNode;
  autoComplete: string;
}

export function Field(props: FieldProps) {
  const { name, label, type = "text", value, onChange, check, serverError, hint, autoComplete } = props;
  const id = useId();
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState(false);
  const error = serverError || (touched ? check?.(value) : "");

  return (
    <div className="px-4 transition-colors first:rounded-t-[11px] last:rounded-b-[11px] focus-within:bg-white focus-within:inset-ring-2 focus-within:inset-ring-ink">
      <div className="flex min-h-12 items-center gap-3">
        <label htmlFor={id} className="w-22 shrink-0 text-[0.9375rem] font-medium">
          {label}
        </label>
        <input
          id={id}
          name={name}
          type={type === "password" && shown ? "text" : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => value && setTouched(true)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-note`}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none"
        />
        {type === "password" && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-label={shown ? "Hide password" : "Show password"}
            className={`${cornerLink} -mr-2.5`}
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      <p
        id={`${id}-note`}
        className={`text-sm ${error ? "pb-3 font-medium text-alarm" : "text-ink-soft"} ${!error && hint ? "pb-3" : ""}`}
      >
        {error || hint}
      </p>
    </div>
  );
}

export function FieldGroup({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-ink/15 rounded-xl border border-ink/55 bg-white/70">{children}</div>
  );
}

export function useSubmit(
  action: (cancel: AbortSignal) => Promise<void>,
  validate: () => FieldErrors,
) {
  const form = useRef<HTMLFormElement>(null);
  const sending = useRef<AbortController>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState<FieldErrors>({});

  useEffect(() => () => sending.current?.abort(), []);

  const showErrors = (errors: FieldErrors) => {
    setFields(errors);
    requestAnimationFrame(() =>
      form.current?.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus(),
    );
  };

  const fail = (error: unknown) => {
    const errors = error instanceof ApiError ? error.fields : {};
    const shown = Object.keys(errors).filter((name) => form.current?.elements.namedItem(name));
    const hidden = Object.keys(errors).filter((name) => !shown.includes(name));
    const text = [error instanceof ApiError && error.message, ...hidden.map((name) => errors[name])];
    setMessage(text.filter(Boolean).join(" ") || (shown.length ? "" : describe(error)));
    showErrors(errors);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending.current) return;
    setMessage("");
    const problems = Object.entries(validate()).filter(([, text]) => text);
    if (problems.length) return showErrors(Object.fromEntries(problems));
    const { signal } = (sending.current = new AbortController());
    setPending(true);
    setFields({});
    try {
      await action(signal);
    } catch (error) {
      if (!signal.aborted) fail(error);
    } finally {
      sending.current = null;
      setPending(false);
    }
  };

  const clear = (name: string) => {
    setMessage("");
    setFields(({ [name]: _, ...rest }) => rest);
  };

  return { form, pending, message, fields, onSubmit, clear, fail };
}

export function FormMessage({ children }: { children: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (children) box.current?.focus();
  }, [children]);
  if (!children) return null;
  return (
    <p
      ref={box}
      role="alert"
      tabIndex={-1}
      className="text-center text-[0.9375rem] font-medium text-alarm outline-none"
    >
      {children}
    </p>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
      {pending ? "One moment…" : children}
    </button>
  );
}

export function GoogleButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className={`${quietButton} w-full`}>
      <svg viewBox="0 0 48 48" className="size-4.5" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.8-6.8C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6c4.5-4.2 7.2-10.4 7.2-17.6z" />
        <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
      </svg>
      {children}
    </button>
  );
}

export const checkEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "" : "Enter an email address, like name@example.com.";

export const checkUsername = (value: string) => {
  if (value.length < 3) return "Use at least 3 characters.";
  if (value.length > 30) return "Use 30 characters or fewer.";
  return /^[\p{L}\p{N}_.@+-]+$/u.test(value) ? "" : "Use letters, numbers and . @ + - _ only.";
};

export const PASSWORD_LENGTH = 15;
export const checkPassword = (value: string) =>
  value.length < PASSWORD_LENGTH ? `Use at least ${PASSWORD_LENGTH} characters.` : "";
