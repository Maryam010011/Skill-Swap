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
import { deleteDemoDataAction } from "../actions";

export function DeleteDemoButton() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteDemoDataAction();
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("All demo data deleted.");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>
        Delete all demo data
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete all demo data?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-foreground/80 py-1">
          This permanently removes all users, profiles, offerings, bookings, and
          credit ledger entries that were created with the{" "}
          <code className="rounded bg-muted px-1 text-xs">is_demo = true</code>{" "}
          flag. This cannot be undone.
        </p>
        <DialogFooter showCloseButton>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending ? "Deleting…" : "Yes, delete demo data"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
