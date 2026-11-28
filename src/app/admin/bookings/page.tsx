import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResolveDisputeButtons } from "./_components/resolve-dispute-buttons";
import type { BookingStatus } from "@/types/database";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: BookingStatus[] = [
  "requested",
  "accepted",
  "completed",
  "disputed",
  "cancelled",
  "declined",
];

interface SearchParams {
  status?: string;
  page?: string;
}

const PAGE_SIZE = 20;

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const supabase = await createClient();
  const params = await searchParams;
  const statusFilter = params.status as BookingStatus | undefined;
  const page = Math.max(1, parseInt(params.page ?? "1", 10));

  let query = supabase
    .from("bookings")
    .select(
      `id,
       status,
       scheduled_at,
       credits,
       created_at,
       teacher:profiles!bookings_teacher_id_fkey(username),
       learner:profiles!bookings_learner_id_fkey(username)`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (statusFilter && STATUS_OPTIONS.includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data: bookings, count } = await query;
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  function statusVariant(s: string) {
    if (s === "disputed") return "destructive" as const;
    if (s === "completed") return "secondary" as const;
    return "outline" as const;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold">Bookings ({count ?? 0})</h2>

        {/* Status filter tabs */}
        <div className="flex flex-wrap gap-1.5">
          <a
            href="/admin/bookings"
            className={cn(
              "rounded border border-border/50 px-3 py-1 text-sm transition-colors hover:bg-secondary",
              !statusFilter && "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
            )}
          >
            All
          </a>
          {STATUS_OPTIONS.map((s) => (
            <a
              key={s}
              href={`/admin/bookings?status=${s}`}
              className={cn(
                "rounded border border-border/50 px-3 py-1 text-sm capitalize transition-colors hover:bg-secondary",
                statusFilter === s &&
                  "bg-primary text-primary-foreground border-primary hover:bg-primary/90",
                s === "disputed" && statusFilter !== s &&
                  "border-destructive/50 text-destructive"
              )}
            >
              {s}
            </a>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-foreground/70">
            {statusFilter ? `Showing: ${statusFilter}` : "All bookings"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID (short)</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Learner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Scheduled</TableHead>
                <TableHead className="text-right">Credits</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(bookings ?? []).length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-8 text-center text-foreground/60"
                  >
                    No bookings found.
                  </TableCell>
                </TableRow>
              ) : (
                (bookings ?? []).map((b) => {
                  const teacher = Array.isArray(b.teacher)
                    ? b.teacher[0]
                    : b.teacher;
                  const learner = Array.isArray(b.learner)
                    ? b.learner[0]
                    : b.learner;
                  const isDisputed = b.status === "disputed";

                  return (
                    <TableRow
                      key={b.id}
                      className={
                        isDisputed ? "bg-destructive/5" : undefined
                      }
                    >
                      <TableCell className="font-mono text-xs text-foreground/60">
                        {b.id.slice(0, 8)}
                      </TableCell>
                      <TableCell>@{teacher?.username ?? "?"}</TableCell>
                      <TableCell>@{learner?.username ?? "?"}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(b.status ?? "")}>
                          {b.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-foreground/70">
                        {b.scheduled_at
                          ? new Date(b.scheduled_at).toLocaleString()
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {b.credits}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          {isDisputed && (
                            <ResolveDisputeButtons
                              bookingId={b.id}
                              teacherUsername={teacher?.username ?? "teacher"}
                              learnerUsername={learner?.username ?? "learner"}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-foreground/70">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`/admin/bookings?${statusFilter ? `status=${statusFilter}&` : ""}page=${page - 1}`}
                className="rounded border border-border/50 px-3 py-1 hover:bg-secondary"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`/admin/bookings?${statusFilter ? `status=${statusFilter}&` : ""}page=${page + 1}`}
                className="rounded border border-border/50 px-3 py-1 hover:bg-secondary"
              >
                Next →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
