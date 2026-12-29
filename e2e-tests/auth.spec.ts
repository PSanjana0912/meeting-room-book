import { test, expect } from "@playwright/test";

import { logOut, signUp } from "./fixtures/session";

test("sign-up creates the account, signs in and opens the Rooms page [R1.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
});

test("a taken email shows an error on the sign-up page [R1.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await logOut(page);
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Someone Else");
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill("another1");
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page.getByRole("alert")).toHaveText("That email is already registered.");
  await expect(page).toHaveURL(/\/signup$/);
});

test("a blank field or a short password is refused at sign-up [R1.3]", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill("secret1");
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page.getByRole("alert")).toHaveText("Fill in every field.");
  await expect(page).toHaveURL(/\/signup$/);

  await page.getByLabel("Full name").fill("Alex Morgan");
  await page.getByLabel("Password").fill("abc12");
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page.getByRole("alert")).toHaveText("Use at least 6 characters for the password.");
  await expect(page).toHaveURL(/\/signup$/);
});

test("the right email and password log in and open the Rooms page [R2.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await logOut(page);
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill("secret1");
  await page.getByRole("button", { name: /Log in/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Meeting rooms" })).toBeVisible();
});

test("a wrong password shows an error and stays on the log-in page [R2.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await logOut(page);
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill("wrong-pass");
  await page.getByRole("button", { name: /Log in/ }).click();
  await expect(page.getByRole("alert")).toHaveText("Email or password is wrong.");
  await expect(page).toHaveURL(/\/login$/);
});

test("clicking Log out signs the person out and opens the log-in page [R2.3]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await page.goto("/my-bookings");
  await logOut(page);
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.goto("/my-bookings");
  await expect(page).toHaveURL(/\/login$/);
});

test("a visitor who is not signed in is sent to log in [R3.1]", async ({ page }) => {
  await page.goto("/my-bookings");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("a signed-in person opening log-in is sent to the Rooms page [R3.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);
});

test("sign up, log out and log back in reach the Rooms page [R10.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await logOut(page);
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill("secret1");
  await page.getByRole("button", { name: /Log in/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Meeting rooms" })).toBeVisible();
});
