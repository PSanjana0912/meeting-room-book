import { test, expect } from "@playwright/test";

import { SLOT_STARTS, formatTime } from "../src/lib/rooms";
import {
  accounts,
  createAccount,
  logIn,
} from "../src/lib/users";
import {
  addBooking,
  bookings,
  cancelBooking,
  slotStatuses,
  type BookingRequest,
} from "../src/lib/bookings";

// A fixed clock keeps these rules the same on every day they run.
const NOW = new Date(2030, 0, 10, 8, 0);
const LATER_TODAY = new Date(2030, 0, 10, 12, 0);
const DAY = "2030-01-10";
const ALEX = { name: "Alex Morgan", email: "alex@example.com" };
const SAM = { name: "Sam Lee", email: "sam@example.com" };

function request(overrides: Partial<BookingRequest> = {}): BookingRequest {
  return {
    roomId: "maple",
    date: DAY,
    start: 10 * 60,
    end: 11 * 60,
    title: "Planning",
    ...overrides,
  };
}

test.beforeEach(() => {
  bookings.reset();
  accounts.reset();
});

test("sign-up creates an account and stores no plain password [R1.1]", async () => {
  const result = await createAccount({
    name: "Alex Morgan",
    email: " Alex@Example.com ",
    password: "secret1",
  });
  expect(result).toEqual({
    ok: true,
    name: "Alex Morgan",
    email: "alex@example.com",
  });
  const saved = accounts.get();
  expect(saved).toHaveLength(1);
  expect(saved[0].passwordHash).not.toContain("secret1");
});

test("a taken email is refused at sign-up [R1.2]", async () => {
  await createAccount({ name: "Alex", email: ALEX.email, password: "secret1" });
  const result = await createAccount({
    name: "Someone Else",
    email: ALEX.email,
    password: "another1",
  });
  expect(result).toEqual({ ok: false, problem: "email-taken" });
  expect(accounts.get()).toHaveLength(1);
});

test("a blank sign-up field or a short password is refused [R1.3]", async () => {
  const blank = await createAccount({
    name: "  ",
    email: ALEX.email,
    password: "secret1",
  });
  expect(blank).toEqual({ ok: false, problem: "blank-field" });

  const short = await createAccount({
    name: "Alex",
    email: ALEX.email,
    password: "abc12",
  });
  expect(short).toEqual({ ok: false, problem: "short-password" });
  expect(accounts.get()).toHaveLength(0);
});

test("the right email and password log in [R2.1]", async () => {
  await createAccount({ name: "Alex Morgan", email: ALEX.email, password: "secret1" });
  const result = await logIn(ALEX.email, "secret1");
  expect(result).toEqual({ ok: true, name: "Alex Morgan", email: ALEX.email });
});

test("a wrong password or unknown email is refused at log-in [R2.2]", async () => {
  await createAccount({ name: "Alex Morgan", email: ALEX.email, password: "secret1" });
  expect(await logIn(ALEX.email, "wrong-pass")).toEqual({
    ok: false,
    problem: "wrong-credentials",
  });
  expect(await logIn("nobody@example.com", "secret1")).toEqual({
    ok: false,
    problem: "wrong-credentials",
  });
});


test("each room timeline has 18 slots from 9:00 AM to 5:30 PM [R5.1]", () => {
  expect(SLOT_STARTS).toHaveLength(18);
  expect(formatTime(SLOT_STARTS[0])).toBe("9:00 AM");
  expect(formatTime(SLOT_STARTS[17])).toBe("5:30 PM");
  expect(slotStatuses("maple", DAY, [], NOW)).toHaveLength(18);
});

test("a booked slot shows the booker's name [R5.2]", () => {
  expect(addBooking(request(), ALEX, NOW)).toBeNull();
  const slot = slotStatuses("maple", DAY, bookings.get(), NOW).find(
    (s) => s.start === 10 * 60,
  );
  expect(slot?.status).toBe("booked");
  expect(slot?.booking?.bookerName).toBe("Alex Morgan");
});

test("past and booked slots are not free [R5.3]", () => {
  addBooking(request(), ALEX, NOW);
  const statuses = slotStatuses("maple", DAY, bookings.get(), LATER_TODAY);
  const past = statuses.find((s) => s.start === 9 * 60);
  const booked = statuses.find((s) => s.start === 10 * 60);
  const free = statuses.find((s) => s.start === 15 * 60);
  expect(past?.status).toBe("past");
  expect(booked?.status).toBe("booked");
  expect(free?.status).toBe("free");
});

test("a day with no bookings shows every slot free [R5.4]", () => {
  const statuses = slotStatuses("oak", DAY, [], NOW);
  expect(statuses.every((s) => s.status === "free")).toBe(true);
});

test("a free slot gives its start time for the booking form [R6.1]", () => {
  const slot = slotStatuses("maple", DAY, [], NOW)[2];
  expect(slot.status).toBe("free");
  expect(formatTime(slot.start)).toBe("10:00 AM");
});

test("a valid booking with a title and end time is saved with the booker's name [R6.2]", () => {
  expect(addBooking(request({ title: "Design review" }), ALEX, NOW)).toBeNull();
  const saved = bookings.get();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    title: "Design review",
    bookerName: "Alex Morgan",
    roomId: "maple",
  });
});

test("a blank title is refused [R6.3]", () => {
  expect(addBooking(request({ title: "   " }), ALEX, NOW)).toBe("blank-title");
  expect(bookings.get()).toHaveLength(0);
});

test("an overlap in the same room is refused [R6.4]", () => {
  addBooking(request(), ALEX, NOW);
  expect(
    addBooking(request({ start: 10 * 60 + 30, end: 11 * 60 + 30 }), SAM, NOW),
  ).toBe("room-taken");
  expect(bookings.get()).toHaveLength(1);
});

test("an overlap with another room at the same time is refused [R6.5]", () => {
  addBooking(request(), ALEX, NOW);
  expect(addBooking(request({ roomId: "oak" }), SAM, NOW)).toBe("other-room");
  expect(bookings.get()).toHaveLength(1);
});

test("a booking earlier than now is refused [R6.6]", () => {
  expect(
    addBooking(request({ start: 9 * 60, end: 10 * 60 }), ALEX, LATER_TODAY),
  ).toBe("past");
  expect(bookings.get()).toHaveLength(0);
});

test("back-to-back bookings are allowed [R6.7]", () => {
  expect(addBooking(request(), ALEX, NOW)).toBeNull();
  expect(
    addBooking(request({ roomId: "oak", start: 11 * 60, end: 12 * 60 }), SAM, NOW),
  ).toBeNull();
  expect(
    addBooking(request({ start: 9 * 60, end: 10 * 60 }), SAM, NOW),
  ).toBeNull();
  expect(bookings.get()).toHaveLength(3);
});

test("someone else cannot cancel a booking [R8.1]", () => {
  addBooking(request(), ALEX, NOW);
  const id = bookings.get()[0].id;
  expect(cancelBooking(id, SAM.email)).toBe("not-yours");
  expect(bookings.get()).toHaveLength(1);
  expect(cancelBooking(id, ALEX.email)).toBeNull();
  expect(bookings.get()).toHaveLength(0);
});

test("a booking by another person stays visible without a cancel right [R8.2]", () => {
  addBooking(request(), ALEX, NOW);
  const slot = slotStatuses("maple", DAY, bookings.get(), NOW).find(
    (s) => s.start === 10 * 60,
  );
  expect(slot?.booking?.bookerEmail).toBe(ALEX.email);
  expect(cancelBooking(slot!.booking!.id, SAM.email)).toBe("not-yours");
});
