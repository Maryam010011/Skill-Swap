"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function DailyCreditToast({ granted }: { granted: number }) {
  const router = useRouter();
  const shownRef = React.useRef(false);

  React.useEffect(() => {
    if (granted > 0 && !shownRef.current) {
      shownRef.current = true;
      toast.success(
        `Daily top-up: +${granted} ${granted === 1 ? "credit" : "credits"} added!`
      );
      router.refresh();
    }
  }, [granted, router]);

  return null;
}
