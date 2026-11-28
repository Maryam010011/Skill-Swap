import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DeleteDemoButton } from "./_components/delete-demo-button";

export default async function AdminDemoPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: demoProfiles, count } = await supabase
    .from("profiles")
    .select("id, username, full_name, created_at", { count: "exact" })
    .eq("is_demo", true)
    .order("created_at", { ascending: false });

  const { count: demoOfferingsCount } = await supabase
    .from("offerings")
    .select("id", { count: "exact", head: true })
    .in(
      "teacher_id",
      (demoProfiles ?? []).map((p) => p.id)
    );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Demo data</h2>
        {(count ?? 0) > 0 && <DeleteDemoButton />}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-foreground/70">
            Demo accounts ({count ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(demoProfiles ?? []).length === 0 ? (
            <p className="text-sm text-foreground/60">
              No demo data found. Run{" "}
              <code className="rounded bg-muted px-1 text-xs">
                npm run seed-demo
              </code>{" "}
              to create demo users.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {(demoProfiles ?? []).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2 rounded-lg border border-border/50 bg-secondary/40 px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{p.full_name}</span>
                    <span className="text-foreground/60">@{p.username}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      demo
                    </Badge>
                  </div>
                ))}
              </div>

              <p className="text-sm text-foreground/70">
                {demoOfferingsCount ?? 0} offering
                {(demoOfferingsCount ?? 0) !== 1 ? "s" : ""} created by demo
                accounts.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-foreground/50">
        Demo accounts are created by{" "}
        <code className="rounded bg-muted px-1 text-xs">npm run seed-demo</code>
        . Deleting them removes all associated bookings, messages, credit ledger
        entries, and offerings via cascade.
      </p>
    </div>
  );
}
