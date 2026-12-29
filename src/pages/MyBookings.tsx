import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/states/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useUser } from "@/lib/auth";
import {
  bookings,
  cancelBooking,
  formatDay,
  slotDate,
  type Booking,
} from "@/lib/bookings";
import { ROOMS, formatTime } from "@/lib/rooms";

const startsAt = (b: Booking) => slotDate(b.date, b.start).getTime();

const CANCEL_MESSAGES = {
  "not-yours": "You can only cancel your own bookings.",
  missing: "That booking no longer exists.",
} as const;

const MyBookings = () => {
  const user = useUser();
  const all = bookings.use();
  const [error, setError] = useState<string | null>(null);
  const email = user?.email ?? "";
  const now = new Date();

  const mine = all.filter((b) => b.bookerEmail === email);
  const upcoming = mine
    .filter((b) => slotDate(b.date, b.end) >= now)
    .sort((a, b) => startsAt(a) - startsAt(b));
  const past = mine
    .filter((b) => slotDate(b.date, b.end) < now)
    .sort((a, b) => startsAt(b) - startsAt(a));
  const list = [...upcoming, ...past];

  function cancel(id: string) {
    const problem = cancelBooking(id, email);
    setError(problem ? CANCEL_MESSAGES[problem] : null);
  }

  return (
    <PageContainer>
      <PageHeader
        title="My Bookings"
        description="Your upcoming and past meeting room bookings."
      />

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings yet"
          description="Book a free slot on a room's timeline and it will appear here."
          action={
            <Button asChild className="btn-brand">
              <Link to="/">Browse rooms</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {list.map((b) => {
            const room = ROOMS.find((r) => r.id === b.roomId);
            return (
              <li key={b.id}>
                <Card>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-semibold">{b.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {room?.name} · {formatDay(b.date)} · {formatTime(b.start)} –{" "}
                        {formatTime(b.end)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="shrink-0 text-destructive"
                      onClick={() => cancel(b.id)}
                    >
                      Cancel
                    </Button>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
};

export default MyBookings;
