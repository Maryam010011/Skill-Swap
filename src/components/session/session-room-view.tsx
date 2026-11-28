"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Calendar, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SessionChat, type ChatMessageItem } from "@/components/session/session-chat";
import {
  SessionControls,
  type SessionBookingState,
} from "@/components/session/session-controls";
import type { BookingStatus } from "@/types/database";

interface SessionRoomViewProps {
  initialBooking: SessionBookingState & {
    scheduled_at: string;
  };
  offeringTitle: string;
  skillName: string;
  otherPerson: {
    username: string;
    fullName: string | null;
  };
  currentUserId: string;
  isParticipant: boolean;
  initialMessages: ChatMessageItem[];
  senderNames: Record<string, string>;
  initialHasReviewed: boolean;
}

export function SessionRoomView({
  initialBooking,
  offeringTitle,
  skillName,
  otherPerson,
  currentUserId,
  isParticipant,
  initialMessages,
  senderNames,
  initialHasReviewed,
}: SessionRoomViewProps) {
  const [booking, setBooking] = React.useState(initialBooking);

  // Live updates on booking status & confirmations
  React.useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`session-booking-${initialBooking.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `id=eq.${initialBooking.id}`,
        },
        (payload) => {
          const updated = payload.new as {
            status: BookingStatus;
            meeting_room: string | null;
            meeting_url: string | null;
            teacher_confirmed: boolean;
            learner_confirmed: boolean;
          };
          setBooking((prev) => ({
            ...prev,
            status: updated.status,
            meeting_room: updated.meeting_room,
            meeting_url: updated.meeting_url,
            teacher_confirmed: updated.teacher_confirmed,
            learner_confirmed: updated.learner_confirmed,
          }));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [initialBooking.id]);

  const initials = otherPerson.fullName
    ? otherPerson.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : otherPerson.username[0].toUpperCase();

  const isCompleted = booking.status === "completed";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Link
          href="/bookings"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to bookings
        </Link>

        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/50 bg-card p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="bg-secondary text-foreground">
                {skillName}
              </Badge>
              <Badge
                variant="secondary"
                className={
                  isCompleted
                    ? "bg-highlight text-foreground font-semibold"
                    : "bg-primary/20 text-foreground font-semibold"
                }
              >
                {booking.status}
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold">{offeringTitle}</h1>
            <p className="flex items-center gap-1.5 text-sm text-foreground/75">
              <Calendar className="h-4 w-4" />
              {format(new Date(booking.scheduled_at), "PPp")}
            </p>
          </div>

          <Link
            href={`/u/${otherPerson.username}`}
            className="flex items-center gap-3 rounded-lg border border-border/40 bg-secondary/50 px-3.5 py-2.5 text-foreground no-underline hover:bg-secondary"
          >
            <Avatar className="h-10 w-10 border border-border">
              <AvatarFallback className="bg-card text-xs font-semibold text-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">
                {otherPerson.fullName ?? `@${otherPerson.username}`}
              </p>
              <p className="text-xs text-foreground/70">@{otherPerson.username}</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Mobile view: Tabs for Chat and Details */}
      <div className="md:hidden">
        <Tabs defaultValue="chat">
          <TabsList className="mb-4 w-full">
            <TabsTrigger value="chat" className="flex-1">
              Chat
            </TabsTrigger>
            <TabsTrigger value="details" className="flex-1">
              Details
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chat">
            <SessionChat
              bookingId={booking.id}
              currentUserId={currentUserId}
              isCompleted={isCompleted}
              isReadOnlyObserver={!isParticipant}
              initialMessages={initialMessages}
              senderNames={senderNames}
            />
          </TabsContent>
          <TabsContent value="details">
            <SessionControls
              booking={booking}
              currentUserId={currentUserId}
              isParticipant={isParticipant}
              initialHasReviewed={initialHasReviewed}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop view: 2 columns */}
      <div className="hidden gap-6 md:grid md:grid-cols-3">
        <div className="md:col-span-2">
          <SessionChat
            bookingId={booking.id}
            currentUserId={currentUserId}
            isCompleted={isCompleted}
            isReadOnlyObserver={!isParticipant}
            initialMessages={initialMessages}
            senderNames={senderNames}
          />
        </div>
        <div>
          <SessionControls
            booking={booking}
            currentUserId={currentUserId}
            isParticipant={isParticipant}
            initialHasReviewed={initialHasReviewed}
          />
        </div>
      </div>
    </div>
  );
}
