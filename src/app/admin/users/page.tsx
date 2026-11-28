import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { getUserCreditBalance } from "@/lib/credits";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AdjustCreditsDialog } from "./_components/adjust-credits-dialog";
import { BanToggleDialog } from "./_components/ban-toggle-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SearchParams {
  q?: string;
  page?: string;
}

const PAGE_SIZE = 20;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const supabase = await createClient();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const page = Math.max(1, parseInt(params.page ?? "1", 10));

  let query = supabase
    .from("profiles")
    .select("id, username, full_name, role, is_banned, is_demo, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) {
    query = query.or(`username.ilike.%${q}%,full_name.ilike.%${q}%`);
  }

  const { data: users, count } = await query;
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  // Fetch balances in parallel (capped at PAGE_SIZE rows)
  const balances = await Promise.all(
    (users ?? []).map((u) => getUserCreditBalance(u.id))
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold">Users ({count ?? 0})</h2>
        <form className="w-full max-w-xs">
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search name or username…"
          />
        </form>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-foreground/70">
            All members
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(users ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-foreground/60">
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                (users ?? []).map((user, i) => (
                  <TableRow
                    key={user.id}
                    className={user.is_banned ? "opacity-60" : undefined}
                  >
                    <TableCell className="font-medium">
                      {user.full_name ?? "—"}
                      {user.is_demo && (
                        <Badge variant="secondary" className="ml-1.5 text-[10px]">
                          demo
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-foreground/70">
                      @{user.username}
                    </TableCell>
                    <TableCell className="text-foreground/70">
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {balances[i]}
                    </TableCell>
                    <TableCell>
                      {user.is_banned ? (
                        <Badge variant="destructive">Banned</Badge>
                      ) : user.role === "admin" ? (
                        <Badge variant="secondary">Admin</Badge>
                      ) : (
                        <Badge variant="outline">Active</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <AdjustCreditsDialog
                          userId={user.id}
                          username={user.username}
                        />
                        {user.role !== "admin" && (
                          <BanToggleDialog
                            userId={user.id}
                            username={user.username}
                            isBanned={user.is_banned}
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-foreground/70">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}
                className="rounded border border-border/50 px-3 py-1 hover:bg-secondary"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}
                className="rounded border border-border/50 px-3 py-1 hover:bg-secondary"
              >
                Next →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
