"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function DailyCreditToast({
  userId,
  initialBalance,
}: {
  userId: string;
  initialBalance: number;
}) {
  const router = useRouter();
  const ranRef = React.useRef(false);

  React.useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const todayStr = new Date().toISOString().slice(0, 10);
    const key = `daily_credit_claimed_${userId}_${todayStr}`;

    try {
      if (window.sessionStorage.getItem(key) === "1") {
        return;
      }
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Ignore storage errors in restricted contexts
    }

    const supabase = createClient();
    void supabase.rpc("claim_daily_credit").then(({ data }) => {
      if (typeof data === "number" && data > initialBalance) {
        const diff = data - initialBalance;
        toast.success(
          `Daily top-up: +${diff} ${diff === 1 ? "credit" : "credits"} added!`
        );
        router.refresh();
      }
    });
  }, [userId, initialBalance, router]);

  return null;
}
