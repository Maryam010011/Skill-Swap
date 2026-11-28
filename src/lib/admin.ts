import { notFound } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";

export async function requireAdmin(): Promise<CurrentUser> {
  const current = await getCurrentUser();
  if (!current || current.profile.is_banned || current.role !== "admin") {
    notFound();
  }
  return current;
}
