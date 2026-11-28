"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pause, Play, Pencil, Trash2, Clock } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface DashboardOfferingItem {
  id: string;
  title: string;
  duration_minutes: number;
  status: "active" | "paused";
  skill_name: string;
}

export function MyOfferingsList({
  offerings,
}: {
  offerings: DashboardOfferingItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleToggleStatus(item: DashboardOfferingItem) {
    setBusyId(item.id);
    try {
      const nextStatus = item.status === "active" ? "paused" : "active";
      const supabase = createClient();
      const { error } = await supabase
        .from("offerings")
        .update({ status: nextStatus })
        .eq("id", item.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success(
        nextStatus === "paused" ? "Offering paused" : "Offering resumed"
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: DashboardOfferingItem) {
    setBusyId(item.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("offerings")
        .delete()
        .eq("id", item.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Offering deleted");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (offerings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center">
        <p className="text-sm text-foreground/80">
          You haven&apos;t posted any skill offerings yet.
        </p>
        <Link href="/offerings/new" className="mt-3 inline-block no-underline">
          <Button size="sm">Create your first offering</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {offerings.map((item) => {
        const isBusy = busyId === item.id;
        return (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-3 rounded-lg border border-border/50 bg-secondary/40 p-3.5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/offerings/${item.id}`}
                  className="font-medium text-foreground hover:text-primary"
                >
                  {item.title}
                </Link>
                <Badge
                  variant="secondary"
                  className={
                    item.status === "active"
                      ? "bg-highlight/50 text-foreground"
                      : "bg-muted/30 text-foreground"
                  }
                >
                  {item.status}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-foreground/75">
                <span>{item.skill_name}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {item.duration_minutes} min
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => void handleToggleStatus(item)}
                className="gap-1.5"
              >
                {item.status === "active" ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </>
                )}
              </Button>
              <Link href={`/offerings/${item.id}/edit`} className="no-underline">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isBusy}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </Link>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={isBusy}
                onClick={() => void handleDelete(item)}
                className="gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
