import { test, expect } from "@playwright/test";

import { signUp } from "./fixtures/session";

test("the Rooms page lists the four rooms with their capacity [R4.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await expect(page.getByRole("heading", { name: "Maple Room" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Oak Room" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pine Room" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Willow Room" })).toBeVisible();
  await expect(page.getByText("Capacity: 4 people")).toBeVisible();
  await expect(page.getByText("Capacity: 8 people")).toBeVisible();
  await expect(page.getByText("Capacity: 12 people")).toBeVisible();
  await expect(page.getByText("Capacity: 20 people")).toBeVisible();
});

test("selecting a room opens its day timeline [R4.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await page.getByRole("link", { name: "Open Maple Room timeline" }).click();
  await expect(page).toHaveURL(/\/rooms\/maple$/);
  await expect(page.getByRole("heading", { name: "Maple Room" })).toBeVisible();
  await expect(page.getByTestId("slot")).toHaveCount(18);
});
