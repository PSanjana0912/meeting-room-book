import { test, expect, type Page } from "@playwright/test";

import { dateFromToday, logOut, signUp } from "./fixtures/session";

const DAY = dateFromToday(1);

/** Opens a room's timeline on the chosen day. */
async function openRoom(page: Page, roomId: string, day = DAY) {
  await page.goto(`/rooms/${roomId}`);
  await page.getByLabel("Date").fill(day);
}

/** The timeline row for one 30-minute slot, by its label. */
function slot(page: Page, label: string) {
  return page.getByTestId("slot").filter({ hasText: label });
}

/** Books a slot through the dialog: start row, end time and title. */
async function book(page: Page, startLabel: string, endLabel: string, title: string) {
  await slot(page, startLabel).getByRole("button", { name: "Book" }).click();
  await page.getByLabel("Meeting title").fill(title);
  await page.getByRole("combobox", { name: "End time" }).click();
  await page.getByRole("option", { name: endLabel }).click();
  await page.getByRole("button", { name: "Book room" }).click();
}

test("My Bookings lists room, date, time and title, upcoming first [R7.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "2:00 PM – 2:30 PM", "2:30 PM", "Sprint planning");
  await book(page, "10:00 AM – 10:30 AM", "10:30 AM", "Design review");
  await page.getByRole("link", { name: "My Bookings" }).click();

  const items = page.locator("ul > li");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("Design review");
  await expect(items.nth(0)).toContainText("Maple Room");
  await expect(items.nth(0)).toContainText("10:00 AM – 10:30 AM");
  await expect(items.nth(1)).toContainText("Sprint planning");
  await expect(items.nth(1)).toContainText("2:00 PM – 2:30 PM");
});

test("a person with no bookings sees the empty state [R7.3]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await page.getByRole("link", { name: "My Bookings" }).click();
  await expect(page.getByText("No bookings yet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0);
});

test("other people's bookings are not listed under My Bookings [R7.4]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "10:30 AM", "Design review");
  await logOut(page);

  await signUp(page, "Sam Lee", "sam@example.com");
  await page.getByRole("link", { name: "My Bookings" }).click();
  await expect(page.getByText("No bookings yet")).toBeVisible();
  await expect(page.getByText("Design review")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0);
});
