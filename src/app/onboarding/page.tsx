import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import type { Area, ProfilePrivate, Skill, SkillLevel } from "@/types/database";

export default async function OnboardingPage() {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }
  if (current.profile.is_banned) {
    redirect("/login?banned=1");
  }
  if (current.profile.onboarded) {
    redirect("/dashboard");
  }

  const supabase = await createClient();

  const [privateRes, skillsRes, userSkillsRes, areasRes] = await Promise.all([
    supabase
      .from("profile_private")
      .select("*")
      .eq("user_id", current.authUser.id)
      .maybeSingle(),
    supabase.from("skills").select("*").order("category").order("name"),
    supabase
      .from("user_skills")
      .select("skill_id, kind, level")
      .eq("user_id", current.authUser.id),
    supabase.from("areas").select("id, name, zone").order("zone").order("name"),
  ]);

  const userSkills = userSkillsRes.data ?? [];
  const initialTeach = userSkills
    .filter((s) => s.kind === "teach")
    .map((s) => ({
      skill_id: s.skill_id as string,
      level: (s.level as SkillLevel | null) ?? null,
    }));
  const initialLearn = userSkills
    .filter((s) => s.kind === "learn")
    .map((s) => ({
      skill_id: s.skill_id as string,
      level: (s.level as SkillLevel | null) ?? null,
    }));

  return (
    <OnboardingWizard
      profile={current.profile}
      privateData={(privateRes.data as ProfilePrivate | null) ?? null}
      skills={(skillsRes.data as Skill[]) ?? []}
      areas={(areasRes.data as Area[]) ?? []}
      initialTeach={initialTeach}
      initialLearn={initialLearn}
    />
  );
}
