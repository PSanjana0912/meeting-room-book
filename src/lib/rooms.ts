/**
 * The four fixed meeting rooms and the 30-minute slots of the day timeline.
 * Times are minutes after midnight, so 9:00 AM is 540.
 */
export interface Room {
  id: string;
  name: string;
  capacity: number;
}

export const ROOMS: Room[] = [
  { id: "maple", name: "Maple Room", capacity: 4 },
  { id: "oak", name: "Oak Room", capacity: 8 },
  { id: "pine", name: "Pine Room", capacity: 12 },
  { id: "willow", name: "Willow Room", capacity: 20 },
];

export const DAY_START = 9 * 60;
export const DAY_END = 18 * 60;
const SLOT_MINUTES = 30;

/** The start of each 30-minute slot, from 9:00 AM to 5:30 PM (18 slots). */
export const SLOT_STARTS: number[] = Array.from(
  { length: (DAY_END - DAY_START) / SLOT_MINUTES },
  (_, i) => DAY_START + i * SLOT_MINUTES,
);

/** Formats minutes after midnight as "9:00 AM". */
export function formatTime(minutes: number): string {
  const hours24 = Math.floor(minutes / 60);
  const hours = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const suffix = hours24 < 12 ? "AM" : "PM";
  return `${hours}:${String(minutes % 60).padStart(2, "0")} ${suffix}`;
}
