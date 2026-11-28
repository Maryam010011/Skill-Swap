"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X, Ban, ExternalLink, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";

export interface BookingCardData {
  id: string;
  status: string;
  scheduled_at: string;
  credits: number;
  teacher_id: string;
  learner_id: string;
  meeting_room: string | null;
  offering_title: string;
  skill_name: string;
  other_username: string;
  other_full_name: string | null;
}

function statusColor(status: string) {
  switch (status) {
    case "requested": return "bg-highlight/40 text-foreground";
    case "accepted": return "bg-primary/20 text-foreground";
    case "completed": return "bg-highlight text-foreground font-semibold";
    case "disputed": return "bg-destructive/30 text-foreground";
    case "declined":
    case "cancelled": return "bg-muted/40 text-foreground";
    default: return "bg-secondary text-foreground";
  }
}

export function BookingCard({
  booking,
  viewerId,
}: {
  booking: BookingCardData;
  viewerId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("");

  const isTeacher = booking.teacher_id === viewerId;

  async function rpc(fn: string, args: Record<string, unknown>) {
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc(fn, args);
      if (error) {
        toast.error(error.message);
        return false;
      }
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function handleAccept() {
    const ok = await rpc("respond_booking", { p_booking_id: booking.id, p_accept: true });
    if (ok) toast.success("Booking accepted! A session room has been created.");
  }

  async function handleDecline() {
    const ok = await rpc("respond_booking", { p_booking_id: booking.id, p_accept: false });
    if (ok) toast.success("Booking declined. The learner has been refunded.");
  }

  async function handleCancel() {
    const ok = await rpc("cancel_booking", { p_booking_id: booking.id });
    if (ok) {
      toast.success("Booking cancelled. Credits have been refunded.");
      setCancelOpen(false);
    }
  }

  async function handleConfirm() {
    const ok = await rpc("confirm_completion", { p_booking_id: booking.id });
    if (ok) toast.success("Completion confirmed!");
  }

  async function handleReport() {
    if (!reportReason.trim()) {
      toast.error("Please describe the problem before reporting.");
      return;
    }
    const ok = await rpc("report_problem", { p_booking_id: booking.id, p_reason: reportReason.trim() });
    if (ok) {
      toast.success("Problem reported. An admin will review shortly.");
      setReportOpen(false);
      setReportReason("");
    }
  }

  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium text-foreground">{booking.offering_title}</p>
            <Badge className={statusColor(booking.status)} variant="secondary">
              {booking.status}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-foreground/70">
            {booking.skill_name}
          </p>
        </div>
        <span className="text-sm font-semibold text-foreground">
          {booking.credits} {booking.credits === 1 ? "credit" : "credits"}
        </span>
      </div>

      <div className="mb-3 space-y-1 text-xs text-foreground/75">
        <p>
          <span className="font-medium">{isTeacher ? "Learner" : "Teacher"}: </span>
          <Link href={`/u/${booking.other_username}`} className="font-medium text-primary hover:underline">
            {booking.other_full_name ?? `@${booking.other_username}`}
          </Link>
        </p>
        <p>
          <span className="font-medium">Scheduled: </span>
          {format(new Date(booking.scheduled_at), "PPp")}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {/* Teacher: accept / decline a request */}
        {isTeacher && booking.status === "requested" && (
          <>
            <Button size="sm" onClick={handleAccept} disabled={busy} className="gap-1.5">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              {busy ? "Accepting..." : "Accept"}
            </Button>
            <Button size="sm" variant="destructive" onClick={handleDecline} disabled={busy} className="gap-1.5">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
              {busy ? "Declining..." : "Decline"}
            </Button>
          </>
        )}

        {/* Both: cancel */}
        {["requested", "accepted"].includes(booking.status) && (
          <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
            <DialogTrigger
              render={<Button size="sm" variant="outline" disabled={busy} className="gap-1.5" />}
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cancel this booking?</DialogTitle>
                <DialogDescription className="text-foreground/75">
                  {booking.status === "requested"
                    ? "The request will be cancelled and credits refunded immediately."
                    : "Cancelling an accepted booking will refund the learner's credits."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setCancelOpen(false)}>
                  Keep booking
                </Button>
                <Button variant="destructive" onClick={() => void handleCancel()} disabled={busy}>
                  {busy ? "Cancelling..." : "Yes, cancel"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Both: open session room */}
        {(booking.status === "accepted" || booking.status === "completed") && (
          <Link href={`/session/${booking.id}`} className="no-underline">
            <Button size="sm" variant="outline" className="gap-1.5">
              <ExternalLink className="h-3.5 w-3.5" /> Open session room
            </Button>
          </Link>
        )}

        {/* Both: confirm completion */}
        {booking.status === "accepted" && (
          <Button size="sm" variant="secondary" onClick={handleConfirm} disabled={busy} className="gap-1.5">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            {busy ? "Saving..." : "Mark as completed"}
          </Button>
        )}

        {/* Both: report a problem */}
        {["requested", "accepted"].includes(booking.status) && (
          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogTrigger
              render={<Button size="sm" variant="ghost" disabled={busy} className="gap-1.5 text-destructive hover:text-destructive" />}
            >
              <Ban className="h-3.5 w-3.5" /> Report
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Report a problem</DialogTitle>
                <DialogDescription className="text-foreground/75">
                  Describe the issue. An admin will review and resolve the dispute.
                </DialogDescription>
              </DialogHeader>
              <Textarea
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="What happened?"
                rows={4}
              />
              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setReportOpen(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => void handleReport()} disabled={busy}>
                  {busy ? "Reporting..." : "Submit report"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
