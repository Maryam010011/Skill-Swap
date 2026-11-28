import { notFound, redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth";
import { getAppSettings } from "@/lib/credits";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OfferingForm } from "@/components/offerings/offering-form";
import type { Skill } from "@/types/database";

export default async function EditOfferingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { authUser } = await requireOnboardedUser();
  const supabase = await createClient();

  const { data: offering } = await supabase
    .from("offerings")
    .select("*, skills(id, name, category)")
    .eq("id", id)
    .single();

  if (!offering) notFound();
  if (offering.teacher_id !== authUser.id) redirect("/dashboard");

  const [{ data: skills }, settings] = await Promise.all([
    supabase.from("skills").select("*").order("category").order("name"),
    getAppSettings(),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Edit offering</CardTitle>
          <CardDescription className="text-foreground/75">
            Update the details of your skill session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OfferingForm
            skills={(skills as Skill[]) ?? []}
            sessionCost={settings.session_cost}
            mode="edit"
            offeringId={id}
            defaultValues={{
              skillId: offering.skill_id as string,
              title: offering.title as string,
              description: (offering.description as string | null) ?? "",
              durationMinutes: String(offering.duration_minutes) as "30" | "60" | "90",
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
