import { notFound } from "next/navigation";
import Link from "next/link";
import { Clock, Star, BookOpen, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getAppSettings } from "@/lib/credits";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { RequestBookingDialog } from "@/components/bookings/request-booking-dialog";

export default async function OfferingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: offering } = await supabase
    .from("offerings")
    .select(
      "*, skills(name, category), profiles(id, username, full_name, bio, avatar_url, is_demo, areas(name, zone))"
    )
    .eq("id", id)
    .single();

  if (!offering || offering.status !== "active") notFound();

  const teacher = Array.isArray(offering.profiles)
    ? offering.profiles[0]
    : offering.profiles;
  const skill = Array.isArray(offering.skills)
    ? offering.skills[0]
    : offering.skills;

  const [current, settings, ratingRes, reviewsRes] = await Promise.all([
    getCurrentUser(),
    getAppSettings(),
    supabase
      .from("v_profile_rating")
      .select("average_rating, review_count")
      .eq("reviewee_id", teacher?.id)
      .maybeSingle(),
    supabase
      .from("reviews")
      .select("id, rating, comment, created_at, reviewer:reviewer_id(username, full_name)")
      .eq("reviewee_id", teacher?.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const isOwnOffering = current?.authUser.id === teacher?.id;
  const initials = teacher?.full_name
    ? teacher.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : (teacher?.username?.[0] ?? "?").toUpperCase();

  const reviews = ((reviewsRes.data ?? []) as unknown as Array<{
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    reviewer:
      | { username: string; full_name: string | null }
      | { username: string; full_name: string | null }[]
      | null;
  }>).map((r) => ({
    ...r,
    reviewer: Array.isArray(r.reviewer) ? r.reviewer[0] ?? null : r.reviewer,
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="bg-secondary text-foreground">
                {skill?.category}
              </Badge>
              <Badge variant="secondary" className="bg-secondary text-foreground">
                {skill?.name}
              </Badge>
              {teacher?.is_demo && (
                <Badge variant="secondary" className="text-[11px]">
                  Demo
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-semibold">{offering.title as string}</h1>
            <div className="mt-2 flex items-center gap-4 text-sm text-foreground/75">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {offering.duration_minutes as number} minutes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                {settings.session_cost} {settings.session_cost === 1 ? "credit" : "credits"}
              </span>
            </div>
          </div>

          {offering.description && (
            <div className="rounded-xl border border-border/50 bg-card p-5">
              <h2 className="mb-2 font-heading text-base font-semibold">About this session</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                {offering.description as string}
              </p>
            </div>
          )}

          {/* Reviews */}
          <div>
            <h2 className="mb-4 font-heading text-lg font-semibold">
              Reviews
              {reviews.length > 0 && (
                <span className="ml-2 text-sm font-normal text-foreground/75">
                  ({reviews.length})
                </span>
              )}
            </h2>
            {reviews.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-foreground/75">
                No reviews yet — be the first to book a session!
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <Card key={review.id} size="sm">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {review.reviewer?.full_name ?? `@${review.reviewer?.username}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-highlight">
                          <Star className="h-4 w-4 fill-highlight text-highlight" />
                          {review.rating}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="mt-2 text-sm text-foreground/80">{review.comment}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Teacher card + booking */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">About the teacher</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 border border-border">
                  <AvatarFallback className="bg-secondary text-foreground font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <Link
                    href={`/u/${teacher?.username}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {teacher?.full_name ?? teacher?.username}
                  </Link>
                  <p className="text-xs text-foreground/70">@{teacher?.username}</p>
                  {(() => {
                    const areaRel = (teacher as { areas?: { name: string } | { name: string }[] | null } | null)?.areas;
                    const areaObj = Array.isArray(areaRel) ? areaRel[0] : areaRel;
                    if (!areaObj) return null;
                    return (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-foreground/75">
                        <MapPin className="h-3 w-3 text-primary" aria-hidden="true" />
                        {areaObj.name}
                      </p>
                    );
                  })()}
                </div>
              </div>

              {ratingRes.data && (
                <div className="flex items-center gap-1.5 text-sm">
                  <Star className="h-4 w-4 fill-highlight text-highlight" />
                  <span className="font-semibold">
                    {ratingRes.data.average_rating}
                  </span>
                  <span className="text-foreground/70">
                    ({ratingRes.data.review_count}{" "}
                    {ratingRes.data.review_count === 1 ? "review" : "reviews"})
                  </span>
                </div>
              )}

              {teacher?.bio && (
                <>
                  <Separator />
                  <p className="text-sm text-foreground/80">{teacher.bio}</p>
                </>
              )}

              <Separator />

              <Link href={`/u/${teacher?.username}`} className="text-sm font-medium no-underline hover:underline">
                View full profile →
              </Link>
            </CardContent>
          </Card>

          {!isOwnOffering && (
            <RequestBookingDialog
              offeringId={id}
              offeringTitle={offering.title as string}
              durationMinutes={offering.duration_minutes as number}
              sessionCost={settings.session_cost}
              isLoggedIn={!!current}
            />
          )}

          {isOwnOffering && (
            <div className="rounded-lg border border-border/50 bg-secondary/40 p-4 text-center text-sm text-foreground/75">
              This is your offering.{" "}
              <Link href={`/offerings/${id}/edit`} className="font-medium">
                Edit it
              </Link>{" "}
              from your dashboard.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
