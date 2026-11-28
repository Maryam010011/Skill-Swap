import { Skeleton } from "@/components/ui/skeleton";

export default function OfferingLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:px-6">
      {/* Hero section: teacher avatar + title + request button */}
      <div className="rounded-xl border p-6 mb-6">
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <Skeleton className="h-20 w-20 rounded-full shrink-0" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-40" />
            <div className="flex flex-wrap gap-2 pt-1">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-36 rounded-md shrink-0" />
        </div>
      </div>

      {/* Meta row */}
      <div className="flex gap-6 mb-6">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-28" />
      </div>

      {/* Description block */}
      <div className="rounded-xl border p-6 space-y-3">
        <Skeleton className="h-5 w-32 mb-4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
