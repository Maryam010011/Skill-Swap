import { Skeleton } from "@/components/ui/skeleton";

export default function CreditsLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:px-6">
      {/* Page heading */}
      <Skeleton className="h-8 w-36 mb-6" />

      {/* Balance card */}
      <div className="rounded-xl border p-6 mb-8 space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-14 w-32" />
        <div className="flex gap-3 pt-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>

      {/* Transaction history heading */}
      <Skeleton className="h-5 w-44 mb-4" />

      {/* 8 list row skeletons */}
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-3 border-b last:border-0">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
