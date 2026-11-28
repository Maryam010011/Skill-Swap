import { Skeleton } from "@/components/ui/skeleton";

export default function SessionLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 sm:px-6">
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </div>

      {/* Main content: video call card + chat panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Large call card */}
        <div className="lg:col-span-2 rounded-xl border overflow-hidden">
          <Skeleton className="h-96 w-full" />
          <div className="p-4 flex justify-center gap-4">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
          </div>
        </div>

        {/* Chat panel */}
        <div className="rounded-xl border flex flex-col">
          <div className="border-b p-4">
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="flex-1 p-4 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`flex gap-2 ${i % 2 === 0 ? "" : "flex-row-reverse"}`}>
                <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                <Skeleton className="h-9 w-40 rounded-xl" />
              </div>
            ))}
          </div>
          <div className="border-t p-4 flex gap-2">
            <Skeleton className="h-9 flex-1 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}
