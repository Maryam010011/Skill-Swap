import { Skeleton } from "@/components/ui/skeleton";

export default function AdminUsersLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-9 w-56 rounded-lg" />
      </div>
      <div className="rounded-xl border border-border/50 overflow-hidden">
        {/* Table header */}
        <div className="border-b border-border/50 bg-muted/40 px-4 py-3 flex gap-4">
          {[120, 100, 140, 80, 60].map((w, i) => (
            <Skeleton key={i} className="h-4" style={{ width: w }} />
          ))}
        </div>
        {/* Rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="border-b border-border/30 px-4 py-3 flex gap-4 items-center">
            {[120, 100, 140, 80, 60].map((w, j) => (
              <Skeleton key={j} className="h-4" style={{ width: w }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
