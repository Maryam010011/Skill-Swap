import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/demo", label: "Demo data" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border/50 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Admin Panel
          </p>
          <h1 className="text-2xl font-semibold">SkillSwap Administration</h1>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Admin navigation">
          {ADMIN_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-border/50 bg-card px-3 py-1.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-secondary"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {children}
    </div>
  );
}
