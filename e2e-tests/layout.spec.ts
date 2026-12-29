import { expect, test } from "@playwright/test";

import { signUp } from "./fixtures/session";

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the room cards and timeline slots stack in one column [R9.1]", async ({ page }) => {
    await signUp(page, "Phone Tester", "phone@example.com");

    const links = page.getByRole("link", { name: /Open .* timeline/ });
    await expect(links).toHaveCount(4);
    const cards = await Promise.all([0, 1, 2, 3].map((i) => links.nth(i).boundingBox()));
    for (let i = 0; i < cards.length; i++) {
      expect(cards[i]).not.toBeNull();
      if (i > 0) {
        expect(Math.round(cards[i]!.x)).toBe(Math.round(cards[0]!.x));
        expect(cards[i]!.y).toBeGreaterThan(cards[i - 1]!.y);
      }
    }

    await links.first().click();
    const slots = page.getByTestId("slot");
    await expect(slots).toHaveCount(18);
    const first = await slots.nth(0).boundingBox();
    const second = await slots.nth(1).boundingBox();
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(Math.round(second!.x)).toBe(Math.round(first!.x));
    expect(second!.y).toBeGreaterThan(first!.y);
  });
});

test.describe("on a larger screen", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the top bar shows Rooms, My Bookings and Log out [R9.2]", async ({ page }) => {
    await signUp(page, "Wide Tester", "wide@example.com");

    await expect(page.getByRole("link", { name: "Rooms", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "My Bookings", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  });
});

test("a person with no bookings sees a message, not a blank page [R9.3]", async ({ page }) => {
  await signUp(page, "Empty Tester", "empty@example.com");
  await page.getByRole("link", { name: "My Bookings", exact: true }).first().click();

  await expect(page.getByText("No bookings yet")).toBeVisible();
});
