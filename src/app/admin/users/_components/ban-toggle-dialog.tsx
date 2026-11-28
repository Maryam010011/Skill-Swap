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
import { setBanAction } from "../actions";

interface Props {
  userId: string;
  username: string;
  isBanned: boolean;
}

export function BanToggleDialog({ userId, username, isBanned }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await setBanAction(userId, !isBanned);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(
          isBanned ? `@${username} has been unbanned.` : `@${username} has been banned.`
        );
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={isBanned ? "secondary" : "destructive"}
            size="sm"
          />
        }
      >
        {isBanned ? "Unban" : "Ban"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isBanned ? "Unban" : "Ban"} @{username}?
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-foreground/80 py-1">
          {isBanned
            ? "This will restore the user's access to SkillSwap."
            : "This will immediately prevent the user from signing in."}
        </p>

        <DialogFooter showCloseButton>
          <Button
            variant={isBanned ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Saving…" : isBanned ? "Yes, unban" : "Yes, ban"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
