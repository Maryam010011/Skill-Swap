import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import type { Area, ProfilePrivate } from "@/types/database";

export const metadata: Metadata = {
  title: "Profile Settings — SkillSwap",
};

export default async function SettingsPage() {
  const current = await requireOnboardedUser();
  const supabase = await createClient();

  const [privateRes, areasRes] = await Promise.all([
    supabase
      .from("profile_private")
      .select("*")
      .eq("user_id", current.authUser.id)
      .maybeSingle(),
    supabase.from("areas").select("id, name, zone").order("zone").order("name"),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-foreground/80">
          Manage your public profile, area, and private contact details.
        </p>
      </div>

      <ProfileSettingsForm
        profile={current.profile}
        privateData={(privateRes.data as ProfilePrivate | null) ?? null}
        areas={(areasRes.data as Area[]) ?? []}
      />
    </div>
  );
}
