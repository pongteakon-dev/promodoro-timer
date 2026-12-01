import { cornerLink, Frame, Readout } from "@mockup/ui";
import type { ReactNode } from "react";
import { Link } from "react-router";

export function Page({ children, action }: { children: ReactNode; action?: "login" | "signup" }) {
  return (
    <Frame
      action={
        action && (
          <Link to={`/${action}`} className={cornerLink}>
            {action === "login" ? "Log in" : "Sign up"}
          </Link>
        )
      }
    >
      <div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
    </Frame>
  );
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-2.5 text-center">
      <h1 className="title text-[1.75rem]">{title}</h1>
      {children && <p className="text-pretty text-ink-soft">{children}</p>}
    </header>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>;
}
