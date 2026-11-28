import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Coins,
  GraduationCap,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAppSettings } from "@/lib/credits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function HeroMotif() {
  return (
    <svg
      viewBox="0 0 420 340"
      className="h-auto w-full max-w-md mx-auto"
      role="img"
      aria-label="Abstract interlocking shapes representing skill sharing"
    >
      <rect
        x="24"
        y="32"
        width="210"
        height="210"
        rx="36"
        fill="#FFFFFF"
        stroke="#7CA8A1"
        strokeWidth="2"
      />
      <circle cx="130" cy="138" r="68" fill="#0A7B79" opacity="0.92" />
      <rect
        x="176"
        y="92"
        width="210"
        height="210"
        rx="36"
        fill="#FFFFFF"
        stroke="#7CA8A1"
        strokeWidth="2"
      />
      <circle cx="282" cy="196" r="68" fill="#F4A363" opacity="0.9" />
      <circle
        cx="206"
        cy="168"
        r="34"
        fill="#D3F2E9"
        stroke="#0B3B3A"
        strokeWidth="2.5"
      />
      <path
        d="M192 168h28M206 154v28"
        stroke="#0B3B3A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default async function HomePage() {
  const supabase = await createClient();

  const [settings, statsRes, activeOfferingsRes] = await Promise.all([
    getAppSettings(),
    supabase.rpc("public_stats"),
    supabase
      .from("offerings")
      .select("skill_id, skills(id, name, category)")
      .eq("status", "active"),
  ]);

  const rawStats = Array.isArray(statsRes.data)
    ? statsRes.data[0]
    : statsRes.data;
  const stats = {
    members: Number(rawStats?.members_count ?? 0),
    sessions: Number(rawStats?.completed_sessions_count ?? 0),
    skills: Number(rawStats?.skills_count ?? 0),
  };

  // Count active offerings per skill to build Featured skills
  const skillCounts = new Map<
    string,
    { id: string; name: string; category: string; count: number }
  >();
  for (const row of activeOfferingsRes.data ?? []) {
    const skillRel = row.skills as
      | { id: string; name: string; category: string }
      | { id: string; name: string; category: string }[]
      | null;
    const skillObj = Array.isArray(skillRel) ? skillRel[0] : skillRel;
    if (!skillObj) continue;
    const existing = skillCounts.get(skillObj.id);
    if (existing) {
      existing.count += 1;
    } else {
      skillCounts.set(skillObj.id, { ...skillObj, count: 1 });
    }
  }
  const featuredSkills = [...skillCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm">
              <span
                className="h-2 w-2 rounded-full bg-highlight"
                aria-hidden="true"
              />
              Student-led Millennium Fellowship time bank
            </div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Teach what you know. Learn what you want. No money needed.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-foreground/85 sm:text-lg">
              SkillSwap is a free time bank for young people. Share a skill you
              enjoy, earn time credits, and spend them to learn something new
              from another member.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/signup" className="no-underline">
                <Button size="lg" className="gap-2 px-5">
                  Join SkillSwap
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/browse" className="no-underline">
                <Button variant="outline" size="lg" className="px-5">
                  Browse skills
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <HeroMotif />
          </div>
        </div>
      </section>

      {/* Live impact counters */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6" aria-label="Community impact">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 pt-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold">
                  {stats.members}
                </p>
                <p className="text-xs font-medium text-foreground/75">
                  Community members
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 pt-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold">
                  {stats.sessions}
                </p>
                <p className="text-xs font-medium text-foreground/75">
                  Completed sessions
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 pt-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-semibold">
                  {stats.skills}
                </p>
                <p className="text-xs font-medium text-foreground/75">
                  Skills in catalogue
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How it works strip */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">
              How SkillSwap works
            </h2>
            <p className="mt-1 text-sm text-foreground/80">
              Start with {settings.welcome_bonus} welcome{" "}
              {settings.welcome_bonus === 1 ? "credit" : "credits"}, plus{" "}
              {settings.daily_bonus} daily{" "}
              {settings.daily_bonus === 1 ? "credit" : "credits"} when below{" "}
              {settings.daily_cap}.
            </p>
          </div>
          <Link href="/how-it-works" className="text-sm font-medium">
            Read the full rules →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <GraduationCap className="h-5 w-5 text-primary" />
                1. Teach
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-foreground/80">
              Post a 1-on-1 offering in coding, art, languages, or crafts. Every
              session is {settings.session_cost}{" "}
              {settings.session_cost === 1 ? "credit" : "credits"}.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Coins className="h-5 w-5 text-primary" />
                2. Earn
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-foreground/80">
              The learner&apos;s credit is held safely in escrow and released to
              you once both confirm the session happened.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-primary" />
                3. Learn
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-foreground/80">
              Spend your earned credits to book sessions with other members in
              our private session rooms.
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Featured skills row (hidden gracefully when empty) */}
      {featuredSkills.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Featured skills</h2>
            <Link href="/browse" className="text-sm font-medium">
              Explore all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredSkills.map((skill) => (
              <Link
                key={skill.id}
                href={`/browse?skill=${skill.id}`}
                className="no-underline"
              >
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center justify-between pt-5">
                    <div>
                      <p className="font-medium text-foreground">{skill.name}</p>
                      <p className="text-xs text-foreground/70">
                        {skill.category}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-highlight/60 text-foreground"
                    >
                      {skill.count}{" "}
                      {skill.count === 1 ? "offering" : "offerings"}
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Safety & Privacy */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-semibold">
                  Private by default
                </h2>
                <p className="mt-1 text-sm text-foreground/80">
                  Contact details, credit ledgers, bookings, and session chats
                  are strictly isolated per account using Postgres Row Level
                  Security.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-semibold">
                  Fair escrow &amp; reporting
                </h2>
                <p className="mt-1 text-sm text-foreground/80">
                  Credits move only when both participants confirm completion.
                  Cancelled or declined requests are refunded immediately, and
                  any issue can be flagged for review.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
