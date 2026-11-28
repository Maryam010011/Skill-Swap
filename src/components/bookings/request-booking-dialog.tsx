"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Coins, Loader2 } from "lucide-react";

const bookingSchema = z.object({
  scheduledDate: z.string().min(1, "Please select a date"),
  scheduledTime: z.string().min(1, "Please select a time"),
});

type BookingValues = z.infer<typeof bookingSchema>;

interface RequestBookingDialogProps {
  offeringId: string;
  offeringTitle: string;
  durationMinutes: number;
  sessionCost: number;
  isLoggedIn: boolean;
}

export function RequestBookingDialog({
  offeringId,
  offeringTitle,
  durationMinutes,
  sessionCost,
  isLoggedIn,
}: RequestBookingDialogProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [balance, setBalance] = React.useState<number | null>(null);
  const [loadingBalance, setLoadingBalance] = React.useState(false);
  const [minDate] = React.useState(() =>
    format(new Date(Date.now() + 60 * 60 * 1000), "yyyy-MM-dd")
  );

  const form = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      scheduledDate: "",
      scheduledTime: "10:00",
    },
  });

  async function loadBalance() {
    if (!isLoggedIn) return;
    setLoadingBalance(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.rpc("get_balance", { p_user_id: user.id });
      if (typeof data === "number") setBalance(data);
    } finally {
      setLoadingBalance(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      void loadBalance();
    }
  }

  const balanceAfter = balance !== null ? balance - sessionCost : null;
  const canAfford = balance !== null && balance >= sessionCost;

  async function onSubmit(values: BookingValues) {
    if (!isLoggedIn) {
      router.push("/login?next=" + encodeURIComponent(window.location.pathname));
      return;
    }

    const scheduledAt = new Date(`${values.scheduledDate}T${values.scheduledTime}`);
    if (scheduledAt <= new Date()) {
      toast.error("Please choose a time in the future.");
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.rpc("request_booking", {
      p_offering_id: offeringId,
      p_scheduled_at: scheduledAt.toISOString(),
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Booking requested! The teacher will respond soon.");
    setOpen(false);
    router.push("/bookings");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={<Button className="w-full" size="lg" />}
      >
        Request a session
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a session</DialogTitle>
          <DialogDescription className="text-foreground/75">
            {offeringTitle} · {durationMinutes} minutes
          </DialogDescription>
        </DialogHeader>

        {!isLoggedIn ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-foreground/80">
              You need to be signed in to request a booking.
            </p>
            <Button
              className="w-full"
              onClick={() =>
                router.push(
                  "/login?next=" + encodeURIComponent(window.location.pathname)
                )
              }
            >
              Sign in to request
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-2">
              {/* Balance info */}
              <div className="rounded-lg border border-border/50 bg-secondary/50 p-3 text-sm space-y-1">
                {loadingBalance ? (
                  <span className="text-foreground/70">Loading balance...</span>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground/80">Your balance</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Coins className="h-3.5 w-3.5 text-highlight" />
                        {balance ?? "—"} credits
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground/80">Session cost</span>
                      <span className="font-medium text-foreground">
                        −{sessionCost} credit
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/40 pt-1">
                      <span className="font-medium text-foreground">Balance after hold</span>
                      <span
                        className={`font-semibold ${
                          balanceAfter !== null && balanceAfter < 0
                            ? "text-destructive"
                            : "text-foreground"
                        }`}
                      >
                        {balanceAfter ?? "—"} credits
                      </span>
                    </div>
                  </>
                )}
              </div>

              {!canAfford && balance !== null && (
                <div className="rounded-lg border border-destructive bg-destructive/15 px-3 py-2 text-sm text-foreground">
                  You don&apos;t have enough credits. Visit your dashboard tomorrow to earn a daily top-up.
                </div>
              )}

              <FormField
                control={form.control}
                name="scheduledDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" min={minDate} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="scheduledTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time (your local time)</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormDescription>
                      Stored as UTC. Coordinate with the teacher directly after acceptance.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full gap-2"
                disabled={!canAfford || form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {form.formState.isSubmitting
                  ? "Requesting..."
                  : `Request for ${sessionCost} credit`}
              </Button>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
