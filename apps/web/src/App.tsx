import { cornerLink, Editor, Readout } from "@mockup/ui";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { AuthProvider, GuestOnly, RequireUser, RequireUsername, useAuth } from "./auth/AuthProvider";
import { Account } from "./auth/pages/Account";
import { ChooseUsername } from "./auth/pages/ChooseUsername";
import { ForgotPassword } from "./auth/pages/ForgotPassword";
import { GoogleCallback } from "./auth/pages/GoogleCallback";
import { Login } from "./auth/pages/Login";
import { SetPassword } from "./auth/pages/SetPassword";
import { Signup } from "./auth/pages/Signup";

function Home() {
  const { user } = useAuth();
  return (
    <Editor
      action={
        <Link to="/account" className={cornerLink}>
          Account
        </Link>
      }
      left={<Readout label="Logged in as">{user?.username}</Readout>}
    />
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
          </Route>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/auth/google" element={<GoogleCallback />} />
          <Route element={<RequireUser />}>
            <Route path="/welcome" element={<ChooseUsername />} />
            <Route element={<RequireUsername />}>
              <Route path="/" element={<Home />} />
              <Route path="/account" element={<Account />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
