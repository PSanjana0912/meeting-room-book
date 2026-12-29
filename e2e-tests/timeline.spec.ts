import { test, expect, type Page } from "@playwright/test";

import { dateFromToday, signUp } from "./fixtures/session";

async function openRoom(page: Page, room: string, date: string) {
  await page.goto(`/rooms/${room}`);
  await page.getByLabel("Date").fill(date);
}

function slot(page: Page, start: string, end: string) {
  return page.getByTestId("slot").filter({ hasText: `${start} – ${end}` });
}

async function startBooking(page: Page, start: string, end: string) {
  await slot(page, start, end).getByRole("button", { name: "Book" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

async function chooseEnd(page: Page, end: string) {
  await page.getByRole("combobox", { name: "End time" }).click();
  await page.getByRole("option", { name: end, exact: true }).click();
}

async function bookSlot(page: Page, start: string, end: string, title: string, endTime: string) {
  await startBooking(page, start, end);
  await chooseEnd(page, endTime);
  await page.getByLabel("Meeting title").fill(title);
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("the timeline shows 18 slots from 9:00 AM to 6:00 PM for the picked date [R5.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  const tomorrow = dateFromToday(1);
  await openRoom(page, "maple", tomorrow);
  await expect(page.getByLabel("Date")).toHaveValue(tomorrow);
  await expect(page.getByTestId("slot")).toHaveCount(18);
  await expect(page.getByTestId("slot").first()).toContainText("9:00 AM – 9:30 AM");
  await expect(page.getByTestId("slot").last()).toContainText("5:30 PM – 6:00 PM");
});

test("a booked slot shows the booker's name [R5.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await bookSlot(page, "10:00 AM", "10:30 AM", "Team sync", "11:00 AM");
  await expect(slot(page, "10:00 AM", "10:30 AM")).toContainText("Team sync");
  await expect(slot(page, "10:00 AM", "10:30 AM")).toContainText("Booked by Alex Morgan");
});

test("past and booked slots cannot be selected [R5.3]", async ({ page }) => {
  await page.clock.setFixedTime(new Date(new Date().setHours(12, 0, 0, 0)));
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(0));
  await expect(slot(page, "9:00 AM", "9:30 AM")).toContainText("Past");
  await expect(slot(page, "9:00 AM", "9:30 AM").getByRole("button", { name: "Book" })).toHaveCount(0);

  await bookSlot(page, "2:00 PM", "2:30 PM", "Planning", "3:00 PM");
  await expect(slot(page, "2:00 PM", "2:30 PM").getByRole("button", { name: "Book" })).toHaveCount(0);
});

test("a day with no bookings shows every slot as free [R5.4]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "pine", dateFromToday(2));
  await expect(page.getByTestId("slot").filter({ hasText: "Free" })).toHaveCount(18);
});

test("clicking a free slot opens the booking form with the start time filled in [R6.1]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await startBooking(page, "2:00 PM", "2:30 PM");
  await expect(page.getByLabel("Start time")).toHaveValue("2:00 PM");
  await expect(page.getByRole("combobox", { name: "End time" })).toBeVisible();
});

test("a title and a later end time save the booking to the timeline [R6.2]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await bookSlot(page, "2:00 PM", "2:30 PM", "Sprint planning", "3:00 PM");
  await expect(slot(page, "2:00 PM", "2:30 PM")).toContainText("Sprint planning");
  await expect(slot(page, "2:30 PM", "3:00 PM")).toContainText("Booked by Alex Morgan");
});

test("a blank meeting title is refused [R6.3]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await startBooking(page, "4:00 PM", "4:30 PM");
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter a meeting title.");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(slot(page, "4:00 PM", "4:30 PM")).toContainText("Free");
});

test("an overlapping booking in the same room is refused [R6.4]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await bookSlot(page, "2:00 PM", "2:30 PM", "Standup", "3:00 PM");
  await startBooking(page, "1:00 PM", "1:30 PM");
  await chooseEnd(page, "2:30 PM");
  await page.getByLabel("Meeting title").fill("Overlap");
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("This room is already booked for part of that time.");
  await expect(slot(page, "1:00 PM", "1:30 PM")).toContainText("Free");
});

test("a booking clashing with another room at the same time is refused [R6.5]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  const tomorrow = dateFromToday(1);
  await openRoom(page, "maple", tomorrow);
  await bookSlot(page, "2:00 PM", "2:30 PM", "Standup", "3:00 PM");
  await openRoom(page, "oak", tomorrow);
  await startBooking(page, "1:30 PM", "2:00 PM");
  await chooseEnd(page, "2:30 PM");
  await page.getByLabel("Meeting title").fill("Other room");
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("Another room is already booked at this time.");
});

test("a time that has already passed is refused [R6.6]", async ({ page }) => {
  const noon = new Date(new Date().setHours(12, 0, 0, 0));
  await page.clock.setFixedTime(noon);
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(0));
  await startBooking(page, "12:30 PM", "1:00 PM");
  await page.getByLabel("Meeting title").fill("Too late");
  await page.clock.setFixedTime(new Date(new Date().setHours(13, 0, 0, 0)));
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByRole("alert")).toHaveText("That time has already passed.");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a booking may start exactly when another ends [R6.7]", async ({ page }) => {
  await signUp(page, "Alex Morgan", "alex@example.com");
  await openRoom(page, "maple", dateFromToday(1));
  await bookSlot(page, "1:00 PM", "1:30 PM", "First", "2:00 PM");
  await bookSlot(page, "2:00 PM", "2:30 PM", "Second", "3:00 PM");
  await expect(slot(page, "2:00 PM", "2:30 PM")).toContainText("Second");
  await expect(slot(page, "1:00 PM", "1:30 PM")).toContainText("First");
});
