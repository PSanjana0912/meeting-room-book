import { test, expect } from "@playwright/test";

test("clicking Log out signs the person out and opens the log-in page [R2.3]", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "app:session",
      JSON.stringify({ name: "Alex Morgan", email: "alex@example.com" }),
    ),
  );
  await page.goto("/my-bookings");
  await page.getByRole("button", { name: "Log out" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Email")).toBeVisible();

  await page.goto("/my-bookings");
  await expect(page).toHaveURL(/\/login$/);
});
