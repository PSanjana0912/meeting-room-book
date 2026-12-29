import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUser } from "@/lib/auth";
import { addBooking, formatDay, type BookingProblem } from "@/lib/bookings";
import { DAY_END, formatTime, type Room } from "@/lib/rooms";

const PROBLEM_MESSAGES: Record<BookingProblem, string> = {
  "blank-title": "Enter a meeting title.",
  "bad-times": "The end time must be after the start time.",
  past: "That time has already passed.",
  "too-far": "You can book up to 30 days ahead.",
  "room-taken": "This room is already booked for part of that time.",
  "other-room": "Another room is already booked at this time.",
};

/** The form for a free slot: the start is fixed, and the person picks an end and a title. */
export function BookingDialog({
  room,
  date,
  start,
  onClose,
}: {
  room: Room;
  date: string;
  start: number;
  onClose: () => void;
}) {
  const user = useUser();
  const [title, setTitle] = useState("");
  const [end, setEnd] = useState(start + 30);
  const [error, setError] = useState<string | null>(null);
  const endTimes = Array.from(
    { length: (DAY_END - start) / 30 },
    (_, i) => start + 30 * (i + 1),
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const problem = addBooking(
      { roomId: room.id, date, start, end, title },
      { name: user.name, email: user.email ?? "" },
    );
    if (problem) {
      setError(PROBLEM_MESSAGES[problem]);
      return;
    }
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book {room.name}</DialogTitle>
          <DialogDescription>{formatDay(date)}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-time">Start time</Label>
              <Input id="start-time" value={formatTime(start)} readOnly />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time">End time</Label>
              <Select value={String(end)} onValueChange={(value) => setEnd(Number(value))}>
                <SelectTrigger id="end-time">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {endTimes.map((time) => (
                    <SelectItem key={time} value={String(time)}>
                      {formatTime(time)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="meeting-title">Meeting title</Label>
            <Input
              id="meeting-title"
              value={title}
              maxLength={80}
              placeholder="e.g. Sprint planning"
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="btn-brand">
              Book room
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
