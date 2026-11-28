"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  Coins,
  User as UserIcon,
  LayoutDashboard,
  Calendar,
  Settings,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user: {
    id: string;
    email?: string;
    fullName?: string;
    username?: string;
    isAdmin?: boolean;
  } | null;
  creditBalance: number;
  pendingBookingsCount: number;
}

export function Navbar({
  user,
  creditBalance,
  pendingBookingsCount,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [realtimePendingCount, setRealtimePendingCount] = React.useState<number | null>(null);
  const livePendingCount = realtimePendingCount ?? pendingBookingsCount;

  // Subscribe to Realtime changes on bookings involving this user
  React.useEffect(() => {
    if (!user?.id) return;

    const supabase = createClient();

    async function refreshPendingCount() {
      const { count } = await supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("teacher_id", user!.id)
        .eq("status", "requested");

      if (typeof count === "number") {
        setRealtimePendingCount(count);
      }
      router.refresh();
    }

    const channel = supabase
      .channel(`navbar-bookings-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `teacher_id=eq.${user.id}`,
        },
        () => {
          void refreshPendingCount();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `learner_id=eq.${user.id}`,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, router]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
        return;
      }
      setMobileOpen(false);
      router.push("/");
      router.refresh();
      toast.success("Signed out");
    } finally {
      setSigningOut(false);
    }
  }

  const navLinks = [
    { href: "/browse", label: "Browse" },
    { href: "/how-it-works", label: "How it works" },
  ];

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? "U";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/50 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground no-underline hover:opacity-90"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_2px_0_0_var(--primary-shadow)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="12" r="5" />
                <circle cx="15" cy="12" r="5" />
              </svg>
            </span>
            <span className="font-heading text-xl font-semibold tracking-tight">
              SkillSwap
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium no-underline transition-colors hover:text-primary",
                    isActive ? "text-primary font-semibold" : "text-foreground/80"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            {user && (
              <Link
                href="/bookings"
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-medium no-underline transition-colors hover:text-primary",
                  pathname === "/bookings"
                    ? "text-primary font-semibold"
                    : "text-foreground/80"
                )}
              >
                <span>Bookings</span>
                {livePendingCount > 0 && (
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-[11px] font-semibold text-foreground"
                    aria-label={`${livePendingCount} pending booking requests`}
                  >
                    {livePendingCount}
                  </span>
                )}
              </Link>
            )}
            {user?.isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "text-sm font-medium no-underline transition-colors hover:text-primary",
                  pathname.startsWith("/admin")
                    ? "text-primary font-semibold"
                    : "text-foreground/80"
                )}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className={cn(
                  "text-sm font-medium no-underline transition-colors hover:text-primary px-2 py-1",
                  pathname === "/dashboard"
                    ? "text-primary font-semibold"
                    : "text-foreground/80"
                )}
              >
                Dashboard
              </Link>
              <Link
                href="/credits"
                className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-foreground border border-foreground/15 no-underline hover:opacity-90"
                title="View credit history"
              >
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {creditBalance} {creditBalance === 1 ? "credit" : "credits"}
                </span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Open user menu"
                >
                  <Avatar className="h-8 w-8 border border-border">
                    <AvatarFallback className="bg-secondary text-foreground text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card">
                  <DropdownMenuItem>
                    <Link
                      href="/dashboard"
                      className="flex w-full items-center gap-2 text-foreground no-underline"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Link
                      href="/bookings"
                      className="flex w-full items-center gap-2 text-foreground no-underline"
                    >
                      <Calendar className="h-4 w-4" />
                      Bookings
                    </Link>
                  </DropdownMenuItem>
                  {user.username && (
                    <DropdownMenuItem>
                      <Link
                        href={`/u/${user.username}`}
                        className="flex w-full items-center gap-2 text-foreground no-underline"
                      >
                        <UserIcon className="h-4 w-4" />
                        Public profile
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem>
                    <Link
                      href="/credits"
                      className="flex w-full items-center gap-2 text-foreground no-underline"
                    >
                      <Coins className="h-4 w-4" />
                      Credit history
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Link
                      href="/settings"
                      className="flex w-full items-center gap-2 text-foreground no-underline"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="text-foreground cursor-pointer"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {signingOut ? "Signing out..." : "Sign out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link href="/login" className="no-underline">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/signup" className="no-underline">
                <Button size="sm">Sign up</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-foreground hover:bg-secondary md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-border/40 bg-card px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium no-underline hover:bg-secondary",
                  pathname === link.href
                    ? "bg-secondary text-primary font-semibold"
                    : "text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}

            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-secondary"
                >
                  Dashboard
                </Link>
                {user.isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-secondary"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/bookings"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-secondary"
                >
                  <span>Bookings</span>
                  {livePendingCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-[11px] font-semibold text-foreground">
                      {livePendingCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/credits"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-foreground no-underline hover:bg-secondary"
                >
                  <span>Credits</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-foreground">
                    <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                    {creditBalance} {creditBalance === 1 ? "credit" : "credits"}
                  </span>
                </Link>
                <Button
                  variant="outline"
                  className="mt-1 w-full justify-start gap-2"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="h-4 w-4" />
                  {signingOut ? "Signing out..." : "Sign out"}
                </Button>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2 border-t border-border/40 pt-3">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="no-underline">
                  <Button variant="outline" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)} className="no-underline">
                  <Button className="w-full">Sign up</Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
