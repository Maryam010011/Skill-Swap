"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  resolveDisputeRefundAction,
  resolveDisputeReleaseAction,
} from "../actions";

interface Props {
  bookingId: string;
  teacherUsername: string;
  learnerUsername: string;
}

export function ResolveDisputeButtons({
  bookingId,
  teacherUsername,
  learnerUsername,
}: Props) {
  const [refundOpen, setRefundOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [isPendingRefund, startRefund] = useTransition();
  const [isPendingRelease, startRelease] = useTransition();

  function handleRefund() {
    startRefund(async () => {
      const result = await resolveDisputeRefundAction(bookingId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`Refunded to @${learnerUsername}.`);
        setRefundOpen(false);
      }
    });
  }

  function handleRelease() {
    startRelease(async () => {
      const result = await resolveDisputeReleaseAction(bookingId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`Credit released to @${teacherUsername}.`);
        setReleaseOpen(false);
      }
    });
  }

  return (
    <div className="flex gap-2">
      {/* Refund learner */}
      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogTrigger render={<Button variant="destructive" size="sm" />}>
          Refund learner
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refund @{learnerUsername}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-foreground/80 py-1">
            The escrowed credit will be returned to the learner and the booking
            will be marked cancelled.
          </p>
          <DialogFooter showCloseButton>
            <Button
              variant="destructive"
              onClick={handleRefund}
              disabled={isPendingRefund}
            >
              {isPendingRefund ? "Saving…" : "Yes, refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Release to teacher */}
      <Dialog open={releaseOpen} onOpenChange={setReleaseOpen}>
        <DialogTrigger render={<Button variant="outline" size="sm" />}>
          Release to teacher
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Release credit to @{teacherUsername}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-foreground/80 py-1">
            The escrowed credit will be paid to the teacher and the booking will
            be marked completed.
          </p>
          <DialogFooter showCloseButton>
            <Button onClick={handleRelease} disabled={isPendingRelease}>
              {isPendingRelease ? "Saving…" : "Yes, release"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
