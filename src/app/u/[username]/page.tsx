import { notFound } from "next/navigation";
import Link from "next/link";
import { Star, BookOpen, GraduationCap, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";


export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, full_name, bio, avatar_url, is_demo, created_at, areas(name, zone)")
    .eq("username", username)
    .eq("is_banned", false)
    .maybeSingle();

  if (!profile) notFound();

  const [userSkillsRes, offeringsRes, ratingRes] = await Promise.all([
    supabase
      .from("user_skills")
      .select("kind, level, skills(name, category)")
      .eq("user_id", profile.id),
    supabase
      .from("offerings")
      .select("id, title, duration_minutes, skills(name, category)")
      .eq("teacher_id", profile.id)
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("v_profile_rating")
      .select("average_rating, review_count")
      .eq("reviewee_id", profile.id)
      .maybeSingle(),
  ]);

  const userSkills = (userSkillsRes.data ?? []) as unknown as Array<{
    kind: "teach" | "learn";
    level: string | null;
    skills:
      | { name: string; category: string }
      | { name: string; category: string }[]
      | null;
  }>;
  const teachSkills = userSkills.filter((s) => s.kind === "teach");
  const learnSkills = userSkills.filter((s) => s.kind === "learn");
  const offerings = offeringsRes.data ?? [];
  const rating = ratingRes.data;

  const areaRel = (profile as { areas?: { name: string; zone: string } | { name: string; zone: string }[] | null }).areas;
  const areaObj = Array.isArray(areaRel) ? areaRel[0] : areaRel;

  const initials = profile.full_name
    ? profile.full_name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : profile.username[0].toUpperCase();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Hero */}
      <div className="mb-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <Avatar className="h-16 w-16 border border-border text-lg">
          <AvatarFallback className="bg-secondary font-semibold text-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">
              {profile.full_name ?? profile.username}
            </h1>
            {profile.is_demo && (
              <Badge variant="secondary" className="text-[11px]">
                Demo
              </Badge>
            )}
          </div>
          <p className="text-sm text-foreground/70">@{profile.username}</p>
          {areaObj && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-foreground/75">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {areaObj.name}
            </p>
          )}
          {rating && Number(rating.review_count) > 0 && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-sm">
              <Star className="h-4 w-4 fill-highlight text-highlight" />
              <span className="font-semibold">{rating.average_rating}</span>
              <span className="text-foreground/70">
                ({rating.review_count}{" "}
                {Number(rating.review_count) === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>
      </div>

      {profile.bio && (
        <Card className="mb-6">
          <CardContent className="pt-4">
            <p className="text-sm leading-relaxed text-foreground/85">{profile.bio}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Skills taught */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="h-4 w-4 text-primary" />
              Teaches
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {teachSkills.length === 0 ? (
              <span className="text-sm text-foreground/70">None listed yet.</span>
            ) : (
              teachSkills.map((item, idx) => {
                const skillObj = Array.isArray(item.skills) ? item.skills[0] : item.skills;
                return (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="bg-secondary text-foreground border border-border/50"
                  >
                    {skillObj?.name}
                    {item.level ? ` (${item.level})` : ""}
                  </Badge>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Skills wanted */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-primary" />
              Wants to learn
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {learnSkills.length === 0 ? (
              <span className="text-sm text-foreground/70">None listed yet.</span>
            ) : (
              learnSkills.map((item, idx) => {
                const skillObj = Array.isArray(item.skills) ? item.skills[0] : item.skills;
                return (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="bg-secondary text-foreground border border-border/50"
                  >
                    {skillObj?.name}
                    {item.level ? ` (${item.level})` : ""}
                  </Badge>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active offerings */}
      {offerings.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 font-heading text-xl font-semibold">Active offerings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {offerings.map((offering) => {
              const skillObj = Array.isArray(offering.skills)
                ? offering.skills[0]
                : offering.skills;
              return (
                <Link
                  key={offering.id}
                  href={`/offerings/${offering.id}`}
                  className="no-underline"
                >
                  <Card className="transition-shadow hover:shadow-md">
                    <CardContent className="pt-4">
                      <p className="font-medium text-foreground">{offering.title as string}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        {skillObj && (
                          <Badge variant="secondary" className="bg-secondary text-foreground">
                            {skillObj.name}
                          </Badge>
                        )}
                        <span className="text-foreground/70">
                          {offering.duration_minutes as number} min
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {offerings.length === 0 && (
        <div className="mt-6 rounded-lg border border-dashed border-border p-6 text-center text-sm text-foreground/70">
          No active offerings yet.
        </div>
      )}
    </div>
  );
}
