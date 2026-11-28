import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SessionRoomView } from "@/components/session/session-room-view";
import type { ChatMessageItem } from "@/components/session/session-chat";
import type { BookingStatus } from "@/types/database";

function NotAllowedView({ message }: { message: string }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <Card className="w-full p-6">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/20 text-foreground">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Access not allowed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-foreground/80">{message}</p>
          <Link href="/bookings" className="inline-block no-underline">
            <Button variant="outline">Back to bookings</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function SessionRoomPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const current = await getCurrentUser();

  if (!current) {
    redirect(`/login?next=${encodeURIComponent(`/session/${bookingId}`)}`);
  }
  if (current.profile.is_banned) {
    redirect("/login?banned=1");
  }
  if (!current.profile.onboarded && current.role !== "admin") {
    redirect("/onboarding");
  }

  const supabase = await createClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      `
      id, status, scheduled_at, meeting_room, meeting_url, credits,
      teacher_id, learner_id, teacher_confirmed, learner_confirmed,
      offerings(title, skills(name)),
      teacher:profiles!teacher_id(id, username, full_name),
      learner:profiles!learner_id(id, username, full_name)
    `
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) {
    return (
      <NotAllowedView message="You do not have permission to open this session room, or the booking does not exist." />
    );
  }

  const isParticipant =
    booking.teacher_id === current.authUser.id ||
    booking.learner_id === current.authUser.id;
  const isAllowedRole = isParticipant || current.role === "admin";
  const status = booking.status as BookingStatus;

  if (!isAllowedRole) {
    return (
      <NotAllowedView message="Only the teacher, learner, or an admin can open this session room." />
    );
  }

  if (status !== "accepted" && status !== "completed") {
    return (
      <NotAllowedView
        message={`This session room is only available for accepted or completed bookings (current status: ${status}).`}
      />
    );
  }

  const offeringRel = booking.offerings as unknown as
    | { title: string; skills: { name: string } | { name: string }[] | null }
    | { title: string; skills: { name: string } | { name: string }[] | null }[]
    | null;
  const offeringObj = Array.isArray(offeringRel) ? offeringRel[0] : offeringRel;
  const skillRel = offeringObj?.skills;
  const skillName = Array.isArray(skillRel)
    ? skillRel[0]?.name ?? "Skill"
    : skillRel?.name ?? "Skill";

  const teacherRaw = Array.isArray(booking.teacher)
    ? booking.teacher[0]
    : booking.teacher;
  const learnerRaw = Array.isArray(booking.learner)
    ? booking.learner[0]
    : booking.learner;

  const isViewerTeacher = booking.teacher_id === current.authUser.id;
  const otherRaw = isViewerTeacher ? learnerRaw : teacherRaw;

  const senderNames: Record<string, string> = {};
  if (teacherRaw) {
    senderNames[teacherRaw.id as string] =
      (teacherRaw.full_name as string | null) ?? `@${teacherRaw.username as string}`;
  }
  if (learnerRaw) {
    senderNames[learnerRaw.id as string] =
      (learnerRaw.full_name as string | null) ?? `@${learnerRaw.username as string}`;
  }

  const [messagesRes, reviewRes] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .eq("booking_id", bookingId)
      .order("created_at", { ascending: true }),
    isParticipant
      ? supabase
          .from("reviews")
          .select("id")
          .eq("booking_id", bookingId)
          .eq("reviewer_id", current.authUser.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <SessionRoomView
      initialBooking={{
        id: booking.id as string,
        status,
        scheduled_at: booking.scheduled_at as string,
        meeting_room: (booking.meeting_room as string | null) ?? null,
        meeting_url: (booking.meeting_url as string | null) ?? null,
        credits: booking.credits as number,
        teacher_id: booking.teacher_id as string,
        learner_id: booking.learner_id as string,
        teacher_confirmed: Boolean(booking.teacher_confirmed),
        learner_confirmed: Boolean(booking.learner_confirmed),
      }}
      offeringTitle={offeringObj?.title ?? "Session"}
      skillName={skillName}
      otherPerson={{
        username: (otherRaw?.username as string) ?? "member",
        fullName: (otherRaw?.full_name as string | null) ?? null,
      }}
      currentUserId={current.authUser.id}
      isParticipant={isParticipant}
      initialMessages={(messagesRes.data ?? []) as ChatMessageItem[]}
      senderNames={senderNames}
      initialHasReviewed={Boolean(reviewRes.data)}
    />
  );
}
