"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export async function resolveDisputeRefundAction(
  bookingId: string
): Promise<{ error?: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_dispute_refund", {
    p_booking_id: bookingId,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  return {};
}

export async function resolveDisputeReleaseAction(
  bookingId: string
): Promise<{ error?: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_dispute_release", {
    p_booking_id: bookingId,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  return {};
}
