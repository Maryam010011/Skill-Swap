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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { adjustCreditsAction } from "../actions";

interface Props {
  userId: string;
  username: string;
}

export function AdjustCreditsDialog({ userId, username }: Props) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    const parsed = parseInt(amount, 10);
    if (isNaN(parsed) || parsed === 0) {
      toast.error("Enter a non-zero integer.");
      return;
    }
    if (!note.trim()) {
      toast.error("A note is required.");
      return;
    }
    startTransition(async () => {
      const result = await adjustCreditsAction(userId, parsed, note.trim());
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`Credits adjusted for @${username}.`);
        setOpen(false);
        setAmount("");
        setNote("");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Adjust credits
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust credits — @{username}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1">
            <Label htmlFor="ac-amount">Amount (positive or negative)</Label>
            <Input
              id="ac-amount"
              type="number"
              placeholder="e.g. 3 or -2"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ac-note">Note (required)</Label>
            <Textarea
              id="ac-note"
              placeholder="Reason for adjustment"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter showCloseButton>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
