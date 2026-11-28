import { createClient } from "@/lib/supabase/server";

export interface AppSettingsMap {
  welcome_bonus: number;
  daily_bonus: number;
  daily_cap: number;
  session_cost: number;
}

export async function getUserCreditBalance(userId?: string): Promise<number> {
  if (
    !userId ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return 0;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_balance", {
      p_user_id: userId,
    });
    if (error || typeof data !== "number") {
      return 0;
    }
    return data;
  } catch {
    return 0;
  }
}

export async function getAppSettings(): Promise<AppSettingsMap> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("key, value");

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    map[row.key] = row.value;
  }

  return {
    welcome_bonus: map.welcome_bonus ?? 2,
    daily_bonus: map.daily_bonus ?? 1,
    daily_cap: map.daily_cap ?? 3,
    session_cost: map.session_cost ?? 1,
  };
}
