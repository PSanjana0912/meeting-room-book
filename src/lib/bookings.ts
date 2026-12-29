/**
 * Meeting bookings kept in browser storage, and the rules for making and
 * cancelling them. Only one booking may cover a time at once, in any room, and
 * back-to-back bookings are allowed.
 */
import { createStore } from "./store";
import { DAY_END, DAY_START, SLOT_STARTS } from "./rooms";

export interface Booking {
  id: string;
  roomId: string;
  /** Local date as YYYY-MM-DD. */
  date: string;
  /** Minutes after midnight. */
  start: number;
  end: number;
  title: string;
  bookerName: string;
  bookerEmail: string;
}

export const bookings = createStore<Booking[]>("bookings", () => []);

export const MAX_DAYS_AHEAD = 30;

export interface BookingRequest {
  roomId: string;
  date: string;
  start: number;
  end: number;
  title: string;
}

export type BookingProblem =
  | "blank-title"
  | "bad-times"
  | "past"
  | "too-far"
  | "room-taken"
  | "other-room";

export type CancelProblem = "missing" | "not-yours";

export interface SlotStatus {
  start: number;
  status: "free" | "booked" | "past";
  booking: Booking | null;
}

/** The local date of a Date as YYYY-MM-DD. */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The local Date and time of a booking day at the given minutes. */
export function slotDate(date: string, minutes: number): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60);
}

/** A booking day as "Fri, 10 Jan 2030". */
export function formatDay(date: string): string {
  return slotDate(date, 0).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Why a booking cannot be saved, or null when it can. */
export function findBookingProblem(
  request: BookingRequest,
  existing: Booking[],
  now: Date,
): BookingProblem | null {
  if (!request.title.trim()) return "blank-title";
  if (
    request.start < DAY_START ||
    request.end > DAY_END ||
    request.end <= request.start
  ) {
    return "bad-times";
  }
  if (slotDate(request.date, request.start) < now) return "past";

  const lastDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + MAX_DAYS_AHEAD,
  );
  if (request.date > toDateKey(lastDay)) return "too-far";

  const clashes = existing.filter(
    (b) =>
      b.date === request.date &&
      b.start < request.end &&
      request.start < b.end,
  );
  if (clashes.some((b) => b.roomId === request.roomId)) return "room-taken";
  if (clashes.length > 0) return "other-room";
  return null;
}

/** Saves a booking for the booker if no rule stops it. */
export function addBooking(
  request: BookingRequest,
  booker: { name: string; email: string },
  now: Date = new Date(),
): BookingProblem | null {
  const problem = findBookingProblem(request, bookings.get(), now);
  if (problem) return problem;
  bookings.set((all) => [
    ...all,
    {
      ...request,
      title: request.title.trim(),
      id: crypto.randomUUID(),
      bookerName: booker.name,
      bookerEmail: booker.email,
    },
  ]);
  return null;
}

/** Removes a booking, but only for the person who made it. */
export function cancelBooking(id: string, email: string): CancelProblem | null {
  const found = bookings.get().find((b) => b.id === id);
  if (!found) return "missing";
  if (found.bookerEmail !== email) return "not-yours";
  bookings.set((all) => all.filter((b) => b.id !== id));
  return null;
}

/** The state of each slot of one room on one day. */
export function slotStatuses(
  roomId: string,
  date: string,
  all: Booking[],
  now: Date,
): SlotStatus[] {
  return SLOT_STARTS.map((start) => {
    const booking =
      all.find(
        (b) =>
          b.roomId === roomId &&
          b.date === date &&
          b.start <= start &&
          start < b.end,
      ) ?? null;
    const status = booking
      ? "booked"
      : slotDate(date, start) < now
        ? "past"
        : "free";
    return { start, status, booking };
  });
}
