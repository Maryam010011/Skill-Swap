"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Video,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import type { BookingStatus } from "@/types/database";

export interface SessionBookingState {
  id: string;
  status: BookingStatus;
  meeting_room: string | null;
  credits: number;
  teacher_id: string;
  learner_id: string;
  teacher_confirmed: boolean;
  learner_confirmed: boolean;
}

interface SessionControlsProps {
  booking: SessionBookingState;
  currentUserId: string;
  isParticipant: boolean;
  initialHasReviewed: boolean;
}

export function SessionControls({
  booking,
  currentUserId,
  isParticipant,
  initialHasReviewed,
}: SessionControlsProps) {
  const router = useRouter();
  const [copied, setCopied] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("");
  const [reporting, setReporting] = React.useState(false);

  // Rating state
  const [hasReviewed, setHasReviewed] = React.useState(initialHasReviewed);
  const [rating, setRating] = React.useState<number>(5);
  const [comment, setComment] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const isTeacher = booking.teacher_id === currentUserId;
  const isCompleted = booking.status === "completed";
  const youConfirmed = isTeacher
    ? booking.teacher_confirmed
    : booking.learner_confirmed;
  const otherConfirmed = isTeacher
    ? booking.learner_confirmed
    : booking.teacher_confirmed;

  const otherUserId = isTeacher ? booking.learner_id : booking.teacher_id;
  const jitsiUrl = booking.meeting_room
    ? `https://meet.jit.si/${booking.meeting_room}`
    : null;

  async function handleCopyLink() {
    if (!jitsiUrl) return;
    try {
      await navigator.clipboard.writeText(jitsiUrl);
      setCopied(true);
      toast.success("Meeting link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  }

  async function handleConfirmCompletion() {
    setConfirming(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("confirm_completion", {
        p_booking_id: booking.id,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Completion confirmed!");
      router.refresh();
    } finally {
      setConfirming(false);
    }
  }

  async function handleReport() {
    if (!reportReason.trim()) {
      toast.error("Please provide a short reason.");
      return;
    }
    setReporting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("report_problem", {
        p_booking_id: booking.id,
        p_reason: reportReason.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Problem reported. An admin will review this booking.");
      setReportOpen(false);
      setReportReason("");
      router.push("/bookings");
      router.refresh();
    } finally {
      setReporting(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error("Please select a rating between 1 and 5.");
      return;
    }
    if (comment.length > 500) {
      toast.error("Comment must be 500 characters or fewer.");
      return;
    }

    setSubmittingReview(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("reviews").insert({
        booking_id: booking.id,
        reviewer_id: currentUserId,
        reviewee_id: otherUserId,
        rating,
        comment: comment.trim() || null,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setHasReviewed(true);
      toast.success("Thank you for your review!");
      router.refresh();
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Join video call card */}
      {jitsiUrl && !isCompleted && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Join video call</CardTitle>
            <CardDescription className="text-foreground/75">
              Opens in a new tab. This room link is private to the two participants.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href={jitsiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block no-underline"
            >
              <Button size="lg" className="w-full gap-2">
                <Video className="h-4 w-4" />
                Join video call
              </Button>
            </a>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full gap-1.5"
              onClick={() => void handleCopyLink()}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied link
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy room link
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Completion card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Session completion</CardTitle>
          <CardDescription className="text-foreground/75">
            {isCompleted
              ? `Completed — ${booking.credits} ${
                  booking.credits === 1 ? "credit was" : "credits were"
                } paid to the teacher.`
              : "Both participants confirm when the session is finished to release the credit."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isCompleted ? (
            <div className="flex items-center gap-2 rounded-lg bg-secondary p-3 text-sm font-medium text-foreground">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
              <span>Session completed and credit released.</span>
            </div>
          ) : (
            <>
              {isParticipant && (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    {youConfirmed ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <Clock className="h-4 w-4 text-muted" />
                    )}
                    <span>
                      {youConfirmed ? "You confirmed" : "You haven't confirmed yet"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {otherConfirmed ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <Clock className="h-4 w-4 text-muted" />
                    )}
                    <span>
                      {otherConfirmed
                        ? "The other person confirmed"
                        : "Waiting for the other person"}
                    </span>
                  </div>
                </div>
              )}

              {isParticipant && !youConfirmed && (
                <Button
                  type="button"
                  className="w-full gap-2"
                  disabled={confirming}
                  onClick={() => void handleConfirmCompletion()}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {confirming ? "Confirming..." : "Mark as completed"}
                </Button>
              )}

              {isParticipant && (
                <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                  <DialogTrigger
                    render={
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="w-full gap-1.5"
                      />
                    }
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Report a problem
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Report a problem</DialogTitle>
                      <DialogDescription className="text-foreground/75">
                        Describe what went wrong. An admin will review and resolve the dispute.
                      </DialogDescription>
                    </DialogHeader>
                    <Textarea
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Briefly describe the issue..."
                      rows={4}
                    />
                    <DialogFooter className="gap-2 sm:gap-0">
                      <Button
                        variant="outline"
                        onClick={() => setReportOpen(false)}
                        disabled={reporting}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => void handleReport()}
                        disabled={reporting}
                      >
                        {reporting ? "Submitting..." : "Submit report"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Rating form (after completion, for participants only) */}
      {isCompleted && isParticipant && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Leave a rating</CardTitle>
            <CardDescription className="text-foreground/75">
              Share feedback about your session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasReviewed ? (
              <div className="rounded-lg bg-secondary p-4 text-center text-sm font-medium text-foreground">
                Thank you for leaving a review!
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="space-y-1.5">
                  <span className="text-sm font-medium">Rating</span>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                        aria-checked={rating === value}
                        role="radio"
                        className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            value <= rating
                              ? "fill-highlight text-highlight"
                              : "text-muted"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="review-comment" className="text-sm font-medium">
                      Comment (optional)
                    </label>
                    <span className="text-xs text-foreground/70">
                      {comment.length}/500
                    </span>
                  </div>
                  <Textarea
                    id="review-comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder="What went well?"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={submittingReview}
                >
                  {submittingReview ? "Submitting..." : "Submit review"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
