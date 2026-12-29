import { ArrowRight, DoorOpen, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROOMS } from "@/lib/rooms";

const Index = () => (
  <PageContainer>
    <PageHeader
      title="Meeting rooms"
      description="Choose a room to see its day at a glance and book a free slot."
    />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {ROOMS.map((room) => (
        <Card key={room.id} className="flex flex-col">
          <CardHeader className="space-y-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
              <DoorOpen className="size-5" />
            </div>
            <div className="space-y-1">
              <CardTitle>{room.name}</CardTitle>
              <CardDescription className="flex items-center gap-1.5">
                <Users className="size-4" />
                Capacity: {room.capacity} people
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="mt-auto">
            <Button asChild className="btn-brand w-full">
              <Link to={`/rooms/${room.id}`} aria-label={`Open ${room.name} timeline`}>
                View timeline
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  </PageContainer>
);

export default Index;
