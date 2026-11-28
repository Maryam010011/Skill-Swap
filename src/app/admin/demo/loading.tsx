import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDemoLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Skeleton className="h-9 w-44 mb-2" />
      <Skeleton className="h-4 w-72 mb-8" />
      <div className="rounded-xl border border-border/50 bg-card p-6 space-y-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-10 w-40 rounded-lg mt-2" />
      </div>
    </div>
  );
}
