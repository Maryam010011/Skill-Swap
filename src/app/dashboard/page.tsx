import Link from "next/link";
import { Coins, Plus, Search, Calendar, BookOpen, GraduationCap } from "lucide-react";
import { format } from "date-fns";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { requireOnboardedUser } from "@/lib/auth";
import { getAppSettings, getUserCreditBalance } from "@/lib/credits";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MyOfferingsList,
  type DashboardOfferingItem,
} from "@/components/dashboard/my-offerings-list";

export default async function DashboardPage() {
  const { authUser, profile } = await requireOnboardedUser();
  const supabase = await createClient();

  const todayStr = new Date().toISOString().slice(0, 10);
  const cookieStore = await cookies();
  const claimedCookie = cookieStore.get("daily_credit_claimed");
  if (!claimedCookie || claimedCookie.value !== todayStr) {
    await supabase.rpc("claim_daily_credit");
    cookieStore.set("daily_credit_claimed", todayStr, {
      maxAge: 86400,
      path: "/",
      httpOnly: true,
      sameSite: "lax",
    });
  }

  const balance = await getUserCreditBalance(authUser.id);

  const [settings, userSkillsRes, offeringsRes, bookingsRes] = await Promise.all([
    getAppSettings(),
    supabase
      .from("user_skills")
      .select("kind, level, skills(name, category)")
      .eq("user_id", authUser.id),
    supabase
      .from("offerings")
      .select("id, title, duration_minutes, status, skills(name)")
      .eq("teacher_id", authUser.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("id, status, scheduled_at, teacher_id, learner_id, offerings(title)")
      .or(`teacher_id.eq.${authUser.id},learner_id.eq.${authUser.id}`)
      .in("status", ["requested", "accepted"])
      .order("scheduled_at", { ascending: true })
      .limit(5),
  ]);

  const userSkills = (userSkillsRes.data ?? []) as Array<{
    kind: "teach" | "learn";
    level: string | null;
    skills: { name: string; category: string } | { name: string; category: string }[] | null;
  }>;

  const teachSkills = userSkills.filter((s) => s.kind === "teach");
  const learnSkills = userSkills.filter((s) => s.kind === "learn");

  const offerings: DashboardOfferingItem[] = (offeringsRes.data ?? []).map(
    (row) => {
      const skillRel = row.skills as { name: string } | { name: string }[] | null;
      const skillName = Array.isArray(skillRel)
        ? skillRel[0]?.name ?? "Skill"
        : skillRel?.name ?? "Skill";
      return {
        id: row.id as string,
        title: row.title as string,
        duration_minutes: row.duration_minutes as number,
        status: row.status as "active" | "paused",
        skill_name: skillName,
      };
    }
  );

  const upcomingBookings = bookingsRes.data ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header & CTAs */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold">
            Welcome back, {profile.full_name || profile.username}
          </h1>
          <p className="mt-1 text-sm text-foreground/80">
            @{profile.username} · Manage your skills, offerings, and upcoming sessions.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/browse" className="no-underline">
            <Button variant="outline" className="gap-2">
              <Search className="h-4 w-4" />
              Browse teachers
            </Button>
          </Link>
          <Link href="/offerings/new" className="no-underline">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Create an offering
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Grid: Credits + Upcoming Bookings */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Credit balance</CardTitle>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1 text-sm font-semibold text-foreground">
                <Coins className="h-4 w-4" />
                {balance} {balance === 1 ? "credit" : "credits"}
              </span>
            </div>
            <CardDescription className="text-foreground/75">
              Each session costs {settings.session_cost}{" "}
              {settings.session_cost === 1 ? "credit" : "credits"}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground/85">
            <p>
              Daily top-up: receive{" "}
              <strong>
                +{settings.daily_bonus}{" "}
                {settings.daily_bonus === 1 ? "credit" : "credits"}
              </strong>{" "}
              once per day on your first visit when your balance is below{" "}
              <strong>{settings.daily_cap}</strong>. Earned credits never expire.
            </p>
            <div className="pt-1">
              <Link href="/credits" className="text-sm font-medium">
                View credit history
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Upcoming bookings</CardTitle>
              <Link href="/bookings" className="text-sm font-medium">
                View all
              </Link>
            </div>
            <CardDescription className="text-foreground/75">
              Pending requests and accepted sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingBookings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-foreground/75">
                No upcoming bookings yet.{" "}
                <Link href="/browse" className="font-medium">
                  Browse teachers
                </Link>{" "}
                to request a session.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingBookings.map((booking) => {
                  const offeringRel = booking.offerings as
                    | { title: string }
                    | { title: string }[]
                    | null;
                  const title = Array.isArray(offeringRel)
                    ? offeringRel[0]?.title ?? "Session"
                    : offeringRel?.title ?? "Session";
                  const roleLabel =
                    booking.teacher_id === authUser.id ? "Teaching" : "Learning";
                  return (
                    <Link
                      key={booking.id}
                      href="/bookings"
                      className="flex items-center justify-between rounded-lg border border-border/50 bg-secondary/40 px-3 py-2 text-sm text-foreground no-underline hover:bg-secondary"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{title}</p>
                        <p className="flex items-center gap-1.5 text-xs text-foreground/75">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(booking.scheduled_at), "PPp")} ·{" "}
                          {roleLabel}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className="ml-2 shrink-0 bg-highlight/50 text-foreground"
                      >
                        {booking.status}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skills Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <GraduationCap className="h-5 w-5 text-primary" />
              Skills I teach
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {teachSkills.map((item, idx) => {
              const skillObj = Array.isArray(item.skills)
                ? item.skills[0]
                : item.skills;
              return (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="bg-secondary text-foreground border border-border/50 px-3 py-1"
                >
                  {skillObj?.name}
                  {item.level ? ` (${item.level})` : ""}
                </Badge>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-5 w-5 text-primary" />
              Skills I want to learn
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {learnSkills.map((item, idx) => {
              const skillObj = Array.isArray(item.skills)
                ? item.skills[0]
                : item.skills;
              return (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="bg-secondary text-foreground border border-border/50 px-3 py-1"
                >
                  {skillObj?.name}
                  {item.level ? ` (${item.level})` : ""}
                </Badge>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* My Offerings */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl">My offerings</CardTitle>
              <CardDescription className="text-foreground/75">
                Sessions you offer to other members.
              </CardDescription>
            </div>
            <Link href="/offerings/new" className="no-underline">
              <Button size="sm" variant="outline" className="gap-1.5">
                <Plus className="h-4 w-4" />
                New offering
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <MyOfferingsList offerings={offerings} />
        </CardContent>
      </Card>
    </div>
  );
}
