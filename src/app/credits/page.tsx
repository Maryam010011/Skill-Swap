import { Coins } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUserCreditBalance } from "@/lib/credits";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import type { CreditLedgerEntry, CreditLedgerType } from "@/types/database";

function typeLabel(type: CreditLedgerType): string {
  switch (type) {
    case "welcome_bonus": return "Welcome bonus";
    case "daily_bonus": return "Daily top-up";
    case "escrow_hold": return "Credit held (booking request)";
    case "escrow_release": return "Payment received for session";
    case "refund": return "Refund";
    case "admin_adjust": return "Admin adjustment";
    default: return type;
  }
}

export default async function CreditsPage() {
  const { authUser } = await requireOnboardedUser();
  const supabase = await createClient();

  const [balance, { data: ledger }] = await Promise.all([
    getUserCreditBalance(authUser.id),
    supabase
      .from("credit_ledger")
      .select("*")
      .eq("user_id", authUser.id)
      .order("created_at", { ascending: false }),
  ]);

  const entries = (ledger ?? []) as CreditLedgerEntry[];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold">Credits</h1>
        <p className="mt-1 text-sm text-foreground/80">
          Your full credit history from the ledger.
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-xl">
            <span>Current balance</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-4 py-1.5 text-base font-semibold text-foreground">
              <Coins className="h-4 w-4" />
              {balance} {balance === 1 ? "credit" : "credits"}
            </span>
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="space-y-1">
        {entries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-foreground/70">
            No credit history yet.
          </div>
        ) : (
          entries.map((entry, idx) => (
            <div key={entry.id}>
              <div className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {typeLabel(entry.type)}
                  </p>
                  {entry.note && (
                    <p className="mt-0.5 truncate text-xs text-foreground/70">
                      {entry.note}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-foreground/60">
                    {format(new Date(entry.created_at), "PPp")}
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className={
                    entry.amount > 0
                      ? "bg-primary/20 text-foreground font-semibold tabular-nums"
                      : "bg-destructive/20 text-foreground font-semibold tabular-nums"
                  }
                >
                  {entry.amount > 0 ? "+" : ""}
                  {entry.amount}
                </Badge>
              </div>
              {idx < entries.length - 1 && <Separator />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
