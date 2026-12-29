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

test("the Rooms page lists the four rooms with their capacity [R4.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  for (const name of ["Maple Room", "Oak Room", "Pine Room", "Willow Room"]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(page.getByText("Capacity: 4 people")).toBeVisible();
});

test("selecting a room opens its day timeline [R4.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await page.getByRole("link", { name: "Open Maple Room timeline" }).click();
  await expect(page).toHaveURL(/\/rooms\/maple$/);
  await expect(page.getByRole("heading", { name: "Maple Room" })).toBeVisible();
});

test("the timeline shows 18 slots from 9:00 AM to 5:30 PM [R5.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await expect(page.getByTestId("slot")).toHaveCount(18);
  await expect(slot(page, "9:00 AM – 9:30 AM")).toBeVisible();
  await expect(slot(page, "5:30 PM – 6:00 PM")).toBeVisible();
});

test("a booked slot shows the booker's name [R5.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "11:00 AM", "Design review");
  await expect(slot(page, "10:00 AM – 10:30 AM")).toContainText("Booked by Alex Morgan");
  await expect(slot(page, "10:30 AM – 11:00 AM")).toContainText("Booked by Alex Morgan");
});

test("a booked slot cannot be selected [R5.3]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "10:30 AM", "Design review");
  await expect(slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" })).toHaveCount(0);
  await expect(slot(page, "10:30 AM – 11:00 AM").getByRole("button", { name: "Book" })).toHaveCount(1);
});

test("a day with no bookings shows every slot free [R5.4]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "oak", dateFromToday(3));
  await expect(page.getByRole("button", { name: "Book", exact: true })).toHaveCount(18);
});

test("clicking a free slot opens the form with the start time filled [R6.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByLabel("Start time")).toHaveValue("10:00 AM");
  await expect(page.getByRole("combobox", { name: "End time" })).toBeVisible();
});

test("a title and a later end time save the booking on the timeline [R6.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "2:00 PM – 2:30 PM", "3:00 PM", "Sprint planning");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(slot(page, "2:00 PM – 2:30 PM")).toContainText("Sprint planning");
  await expect(slot(page, "2:00 PM – 2:30 PM")).toContainText("Alex Morgan");
});

test("a blank title shows a field error and saves nothing [R6.3]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" }).click();
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter a meeting title.");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("an overlap in the same room is refused with a conflict message [R6.4]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "11:00 AM", "Design review");
  await book(page, "9:30 AM – 10:00 AM", "10:30 AM", "Overlap");
  await expect(page.getByRole("alert")).toHaveText(
    "This room is already booked for part of that time.",
  );
  await expect(slot(page, "9:30 AM – 10:00 AM")).toContainText("Free");
});

test("an overlap with another room at the same time is refused [R6.5]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "11:00 AM", "Design review");
  await openRoom(page, "oak");
  await slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" }).click();
  await page.getByLabel("Meeting title").fill("Other room");
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("Another room is already booked at this time.");
});

test("a booking that starts when another ends is accepted [R6.7]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "11:00 AM", "Design review");
  await book(page, "11:00 AM – 11:30 AM", "11:30 AM", "Next meeting");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(slot(page, "11:00 AM – 11:30 AM")).toContainText("Next meeting");
});

test("My Bookings lists a booking and cancelling it frees the slot [R7.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "10:30 AM", "Design review");
  await page.getByRole("link", { name: "My Bookings" }).click();
  await expect(page.getByText("Design review")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("No bookings yet")).toBeVisible();
  await openRoom(page, "maple");
  await expect(slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" })).toHaveCount(1);
});

test("a booking by someone else shows no cancel control [R8.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "10:30 AM", "Design review");
  await logOut(page);
  await signUp(page, "Sam Lee", "sam@example.com");
  await openRoom(page, "maple");
  await expect(slot(page, "10:00 AM – 10:30 AM")).toContainText("Booked by Alex Morgan");
  await expect(slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Cancel" })).toHaveCount(0);
});

test("the main booking flow: book, refuse a double booking, then cancel own booking [R10.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple");
  await book(page, "10:00 AM – 10:30 AM", "11:00 AM", "Design review");
  await expect(slot(page, "10:00 AM – 10:30 AM")).toContainText("Booked by Alex Morgan");

  await book(page, "9:30 AM – 10:00 AM", "10:30 AM", "Double booking");
  await expect(page.getByRole("alert")).toHaveText("This room is already booked for part of that time.");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("link", { name: "My Bookings" }).click();
  await expect(page.getByText("Design review")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("No bookings yet")).toBeVisible();

  await openRoom(page, "maple");
  await expect(slot(page, "10:00 AM – 10:30 AM").getByRole("button", { name: "Book" })).toHaveCount(1);
});
