import { requireOnboardedUser } from "@/lib/auth";
import { getAppSettings } from "@/lib/credits";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OfferingForm } from "@/components/offerings/offering-form";
import type { Skill } from "@/types/database";

export default async function NewOfferingPage() {
  await requireOnboardedUser();
  const supabase = await createClient();

  const [{ data: skills }, settings] = await Promise.all([
    supabase.from("skills").select("*").order("category").order("name"),
    getAppSettings(),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create an offering</CardTitle>
          <CardDescription className="text-foreground/75">
            Share a skill you enjoy teaching. Members can request 1-on-1 sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OfferingForm
            skills={(skills as Skill[]) ?? []}
            sessionCost={settings.session_cost}
            mode="create"
          />
        </CardContent>
      </Card>
    </div>
  );
}
