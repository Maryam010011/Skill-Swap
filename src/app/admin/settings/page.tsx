import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SettingRow } from "./_components/setting-row";

const SETTING_LABELS: Record<string, string> = {
  welcome_bonus: "Welcome bonus (credits)",
  daily_bonus: "Daily top-up amount (credits)",
  daily_cap: "Daily top-up cap (credits)",
  session_cost: "Session cost (credits)",
};

export default async function AdminSettingsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("key, value, description")
    .order("key");

  const rows = settings ?? [];

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold">App settings</h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-foreground/70">
            Credit configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {rows.length === 0 ? (
            <p className="text-sm text-foreground/60">No settings found.</p>
          ) : (
            rows.map((row, i) => (
              <div key={row.key}>
                <SettingRow
                  settingKey={row.key}
                  currentValue={row.value}
                  description={row.description}
                  label={SETTING_LABELS[row.key] ?? row.key}
                />
                {i < rows.length - 1 && <Separator className="mt-5" />}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-foreground/50">
        Changes take effect immediately for all new credit events. Existing
        ledger entries are not retroactively adjusted.
      </p>
    </div>
  );
}
