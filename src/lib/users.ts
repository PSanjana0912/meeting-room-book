/**
 * Demo accounts kept in browser storage. Passwords are stored as SHA-256
 * hashes. This is for the demo only, not real security. Signing in itself is
 * done by the screens with signIn from src/lib/auth.tsx.
 */
import { createStore } from "./store";

export interface Account {
  name: string;
  email: string;
  passwordHash: string;
}

export const accounts = createStore<Account[]>("accounts", () => []);

export type AccountProblem =
  | "blank-field"
  | "short-password"
  | "email-taken"
  | "wrong-credentials";

export type AccountResult =
  | { ok: true; name: string; email: string }
  | { ok: false; problem: AccountProblem };

async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function createAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AccountResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name || !email || !input.password) {
    return { ok: false, problem: "blank-field" };
  }
  if (input.password.length < 6) {
    return { ok: false, problem: "short-password" };
  }
  const passwordHash = await hashPassword(input.password);
  if (accounts.get().some((a) => a.email === email)) {
    return { ok: false, problem: "email-taken" };
  }
  accounts.set((all) => [...all, { name, email, passwordHash }]);
  return { ok: true, name, email };
}

export async function logIn(
  email: string,
  password: string,
): Promise<AccountResult> {
  const normalised = email.trim().toLowerCase();
  const found = accounts.get().find((a) => a.email === normalised);
  const passwordHash = await hashPassword(password);
  if (!found || found.passwordHash !== passwordHash) {
    return { ok: false, problem: "wrong-credentials" };
  }
  return { ok: true, name: found.name, email: found.email };
}
