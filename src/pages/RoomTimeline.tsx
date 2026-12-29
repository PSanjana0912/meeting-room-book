import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { BookingDialog } from "@/components/BookingDialog";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/states/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUser } from "@/lib/auth";
import { MAX_DAYS_AHEAD, bookings, slotStatuses, toDateKey } from "@/lib/bookings";
import { ROOMS, formatTime } from "@/lib/rooms";

const RoomTimeline = () => {
  const { roomId } = useParams();
  const room = ROOMS.find((r) => r.id === roomId);
  const user = useUser();
  const all = bookings.use();
  const now = new Date();
  const [date, setDate] = useState(() => toDateKey(now));
  const [picked, setPicked] = useState<number | null>(null);

  if (!room) {
    return (
      <PageContainer>
        <EmptyState
          title="Room not found"
          description="This room does not exist. Choose a room from the list."
          action={
            <Button asChild variant="outline">
              <Link to="/">Back to rooms</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const lastDay = toDateKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + MAX_DAYS_AHEAD),
  );
  const statuses = slotStatuses(room.id, date, all, now);

  return (
    <PageContainer>
      <PageHeader
        title={room.name}
        description={`Capacity: ${room.capacity} people`}
        actions={
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft className="size-4" />
              All rooms
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:p-6">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              className="sm:w-64"
              value={date}
              min={toDateKey(now)}
              max={lastDay}
              onChange={(e) => e.target.value && setDate(e.target.value)}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Pick a free slot to book it. Slots in the past or already booked cannot be selected.
          </p>
        </CardContent>
      </Card>

      <ol className="divide-y overflow-hidden rounded-lg border bg-card">
        {statuses.map(({ start, status, booking }) => {
          const label = `${formatTime(start)} – ${formatTime(start + 30)}`;
          const mine = booking?.bookerEmail === user?.email;
          return (
            <li
              key={start}
              data-testid="slot"
              className={`flex items-center gap-3 px-4 py-3 sm:px-5 ${
                status === "booked" ? "bg-accent/60" : ""
              }`}
            >
              <span className="w-36 shrink-0 text-sm font-medium sm:w-44">{label}</span>
              <div className="min-w-0 flex-1 text-sm">
                {status === "booked" && booking ? (
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{booking.title}</p>
                    <p className="truncate text-muted-foreground">
                      Booked by {booking.bookerName}
                      {mine ? " (you)" : ""}
                    </p>
                  </div>
                ) : status === "past" ? (
                  <span className="text-muted-foreground">Past</span>
                ) : (
                  <span className="text-muted-foreground">Free</span>
                )}
              </div>
              {status === "free" ? (
                <Button size="sm" className="btn-brand shrink-0" onClick={() => setPicked(start)}>
                  Book
                </Button>
              ) : null}
            </li>
          );
        })}
      </ol>

      {picked !== null ? (
        <BookingDialog
          key={picked}
          room={room}
          date={date}
          start={picked}
          onClose={() => setPicked(null)}
        />
      ) : null}
    </PageContainer>
  );
};

export default RoomTimeline;
