import { Suspense } from "react";
import Link from "next/link";
import { Clock, Star, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getAppSettings } from "@/lib/credits";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BrowseFilters } from "@/components/browse/browse-filters";
import type { Skill } from "@/types/database";

const PAGE_SIZE = 12;

interface BrowsePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    skill?: string;
    sort?: string;
    page?: string;
  }>;
}

async function OfferingsGrid({
  q,
  category,
  skill,
  sort,
  page,
  currentUserId,
  sessionCost,
}: {
  q: string;
  category: string;
  skill: string;
  sort: string;
  page: number;
  currentUserId: string | null;
  sessionCost: number;
}) {
  const supabase = await createClient();

  let query = supabase
    .from("offerings")
    .select(
      category
        ? `id, title, duration_minutes, created_at, teacher_id,
           skills!inner(id, name, category),
           teacher:profiles!teacher_id(id, username, full_name)`
        : `id, title, duration_minutes, created_at, teacher_id,
           skills(id, name, category),
           teacher:profiles!teacher_id(id, username, full_name)`,
      { count: "exact" }
    )
    .eq("status", "active");

  if (currentUserId) {
    query = query.neq("teacher_id", currentUserId);
  }
  if (category) {
    query = query.eq("skills.category", category);
  }
  if (skill) {
    query = query.eq("skill_id", skill);
  }
  if (q) {
    query = query.ilike("title", `%${q}%`);
  }

  query = query.order("created_at", { ascending: false });

  const from = (page - 1) * PAGE_SIZE;
  query = query.range(from, from + PAGE_SIZE - 1);

  const { data: offerings, count } = await query;
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  // Fetch ratings from v_profile_rating for the returned teachers
  const teacherIds = [
    ...new Set((offerings ?? []).map((o) => o.teacher_id as string)),
  ];
  const ratingMap = new Map<
    string,
    { average_rating: number; review_count: number }
  >();

  if (teacherIds.length > 0) {
    const { data: ratings } = await supabase
      .from("v_profile_rating")
      .select("reviewee_id, average_rating, review_count")
      .in("reviewee_id", teacherIds);

    for (const r of ratings ?? []) {
      ratingMap.set(r.reviewee_id as string, {
        average_rating: Number(r.average_rating),
        review_count: Number(r.review_count),
      });
    }
  }

  const sortedOfferings = [...(offerings ?? [])];
  if (sort === "rated") {
    sortedOfferings.sort((a, b) => {
      const ra = ratingMap.get(a.teacher_id as string)?.average_rating ?? 0;
      const rb = ratingMap.get(b.teacher_id as string)?.average_rating ?? 0;
      return rb - ra;
    });
  }

  if (sortedOfferings.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-dashed border-border p-10 text-center">
        <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted" />
        <h2 className="font-heading text-lg font-semibold">No offerings found</h2>
        <p className="mt-1 text-sm text-foreground/75">
          Try adjusting your search or filters. Or{" "}
          <Link href="/offerings/new" className="font-medium">
            create an offering
          </Link>{" "}
          yourself.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sortedOfferings.map((offering) => {
          const teacher = Array.isArray(offering.teacher)
            ? offering.teacher[0]
            : offering.teacher;
          const skillObj = Array.isArray(offering.skills)
            ? offering.skills[0]
            : offering.skills;
          const rating = ratingMap.get(offering.teacher_id as string);

          const initials = teacher?.full_name
            ? teacher.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
            : (teacher?.username?.[0] ?? "?").toUpperCase();

          return (
            <Link
              key={offering.id}
              href={`/offerings/${offering.id}`}
              className="no-underline"
            >
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-8 w-8 border border-border">
                        <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {teacher?.full_name ?? teacher?.username}
                        </p>
                        <p className="text-xs text-foreground/70">
                          @{teacher?.username}
                        </p>
                      </div>
                    </div>
                    {rating && Number(rating.review_count) > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-foreground">
                        <Star className="h-3.5 w-3.5 fill-highlight text-highlight" />
                        {rating.average_rating}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div>
                    <p className="line-clamp-2 font-medium text-foreground leading-snug">
                      {offering.title as string}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {skillObj && (
                      <Badge variant="secondary" className="bg-secondary text-foreground text-xs">
                        {skillObj.name}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-foreground/70">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {offering.duration_minutes as number} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <BookOpen className="h-3.5 w-3.5" />
                      {sessionCost} {sessionCost === 1 ? "credit" : "credits"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {page > 1 && (
            <Link
              href={`/browse?q=${q}&category=${category}&skill=${skill}&sort=${sort}&page=${page - 1}`}
              className="no-underline"
            >
              <Button variant="outline" size="sm">
                Previous
              </Button>
            </Link>
          )}
          <span className="text-sm text-foreground/75">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={`/browse?q=${q}&category=${category}&skill=${skill}&sort=${sort}&page=${page + 1}`}
              className="no-underline"
            >
              <Button variant="outline" size="sm">
                Next
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function OfferingsGridSkeleton() {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex justify-between">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-3.5 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const category = sp.category ?? "";
  const skill = sp.skill ?? "";
  const sort = sp.sort ?? "newest";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));

  const [current, supabase, settings] = await Promise.all([
    getCurrentUser(),
    createClient(),
    getAppSettings(),
  ]);

  const { data: skills } = await supabase
    .from("skills")
    .select("id, name, category")
    .order("category")
    .order("name");

  const categories = [...new Set((skills as Skill[] ?? []).map((s) => s.category))].sort();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Browse skills</h1>
          <p className="mt-1 text-sm text-foreground/80">
            Find a session, request a booking, and learn something new.
          </p>
        </div>
        <Link href="/offerings/new" className="no-underline">
          <Button variant="outline">Create an offering</Button>
        </Link>
      </div>

      <BrowseFilters
        categories={categories}
        skills={(skills as Skill[]) ?? []}
        defaultQ={q}
        defaultCategory={category}
        defaultSkill={skill}
        defaultSort={sort}
      />

      <Suspense fallback={<OfferingsGridSkeleton />}>
        <OfferingsGrid
          q={q}
          category={category}
          skill={skill}
          sort={sort}
          page={page}
          currentUserId={current?.authUser.id ?? null}
          sessionCost={settings.session_cost}
        />
      </Suspense>
    </div>
  );
}
