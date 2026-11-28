import { Skeleton } from "@/components/ui/skeleton";

export default function AdminBookingsLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Skeleton className="h-9 w-40 mb-6" />
      <div className="rounded-xl border border-border/50 overflow-hidden">
        <div className="border-b border-border/50 bg-muted/40 px-4 py-3 flex gap-4">
          {[140, 100, 80, 80, 80].map((w, i) => (
            <Skeleton key={i} className="h-4" style={{ width: w }} />
          ))}
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="border-b border-border/30 px-4 py-3 flex gap-4 items-center">
            {[140, 100, 80, 80, 80].map((w, j) => (
              <Skeleton key={j} className="h-4" style={{ width: w }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
