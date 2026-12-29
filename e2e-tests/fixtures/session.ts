import { expect, type Page } from "@playwright/test";

/** Signs up a demo account through the sign-up form and waits for the Rooms page. */
export async function signUp(page: Page, name: string, email: string, password = "secret1") {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page.getByRole("heading", { name: "Meeting rooms" })).toBeVisible();
}

/** Logs out with the top-bar button and waits for the log-in page. */
export async function logOut(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** A local YYYY-MM-DD date, a number of days from today. */
export function dateFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}
