"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export async function adjustCreditsAction(
  userId: string,
  amount: number,
  note: string
): Promise<{ error?: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_adjust_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_note: note,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/users");
  return {};
}

export async function setBanAction(
  userId: string,
  banned: boolean
): Promise<{ error?: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.rpc("admin_set_ban", {
    p_user_id: userId,
    p_banned: banned,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/users");
  return {};
}
