"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export async function deleteDemoDataAction(): Promise<{ error?: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_demo_data");
  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/demo");
  return {};
}
