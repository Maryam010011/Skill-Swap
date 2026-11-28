"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export async function updateSettingsAction(
  key: string,
  value: number
): Promise<{ error?: string }> {
  await requireAdmin();
  if (!Number.isInteger(value) || value < 0) {
    return { error: "Value must be a non-negative integer." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_settings", {
    p_key: key,
    p_value: value,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/settings");
  revalidatePath("/");
  revalidatePath("/how-it-works");
  return {};
}
