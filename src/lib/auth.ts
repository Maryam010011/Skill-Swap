import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";
import type { User } from "@supabase/supabase-js";

export interface CurrentUser {
  authUser: User;
  profile: Profile;
  role: UserRole;
}

export const getCurrentUser = cache(async function getCurrentUser(): Promise<CurrentUser | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, full_name, bio, avatar_url, area_id, role, is_banned, is_demo, onboarded, created_at")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return null;
  }

  return {
    authUser: user,
    profile: profile as Profile,
    role: (profile as Profile).role,
  };
});

export async function requireOnboardedUser(): Promise<CurrentUser> {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }
  if (current.profile.is_banned) {
    redirect("/login?banned=1");
  }
  if (!current.profile.onboarded) {
    redirect("/onboarding");
  }
  return current;
}
