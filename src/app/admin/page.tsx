import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [profilesRes, offeringsRes, bookingsRes, ledgerRes] = await Promise.all([
    supabase.from("profiles").select("id, role, is_banned, is_demo"),
    supabase.from("offerings").select("id, status"),
    supabase.from("bookings").select("id, status"),
    supabase.from("credit_ledger").select("amount"),
  ]);

  const profiles = profilesRes.data ?? [];
  const offerings = offeringsRes.data ?? [];
  const bookings = bookingsRes.data ?? [];
  const ledger = ledgerRes.data ?? [];

  const totalMembers = profiles.filter((p) => p.role === "user").length;
  const activeOfferings = offerings.filter((o) => o.status === "active").length;
  const completedSessions = bookings.filter((b) => b.status === "completed").length;
  const creditsInCirculation = ledger.reduce(
    (sum, row) => sum + Number(row.amount ?? 0),
    0
  );

  const statusCounts = bookings.reduce<Record<string, number>>((acc, b) => {
    const st = b.status as string;
    acc[st] = (acc[st] ?? 0) + 1;
    return acc;
  }, {});

  const statuses = [
    "requested",
    "accepted",
    "completed",
    "disputed",
    "cancelled",
    "declined",
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground/75">
              Total members
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-semibold">{totalMembers}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground/75">
              Active offerings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-semibold">{activeOfferings}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground/75">
              Completed sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-semibold">{completedSessions}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground/75">
              Credits in circulation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-semibold">
              {creditsInCirculation}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bookings by status</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {statuses.map((st) => (
            <div
              key={st}
              className="flex items-center gap-2 rounded-lg border border-border/50 bg-secondary/40 px-3.5 py-2"
            >
              <span className="text-sm font-medium capitalize">{st}</span>
              <Badge
                variant="secondary"
                className={
                  st === "disputed"
                    ? "bg-destructive/30 text-foreground"
                    : "bg-highlight/60 text-foreground"
                }
              >
                {statusCounts[st] ?? 0}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
