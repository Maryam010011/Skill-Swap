import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserCreditBalance } from "@/lib/credits";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SkillSwap — Time Bank for Skills",
    template: "%s | SkillSwap",
  },
  description:
    "Teach what you know, earn credits, and learn what you want. A free, student-led time bank for young people.",
  openGraph: {
    title: "SkillSwap — Time Bank for Skills",
    description:
      "Teach what you know, earn credits, and learn what you want. No money needed.",
    type: "website",
  },
};

async function getNavData() {
  try {
    const current = await getCurrentUser();
    if (!current || current.profile.is_banned) {
      return { user: null, creditBalance: 0, pendingBookingsCount: 0 };
    }

    const supabase = await createClient();
    const [creditBalance, pendingResult] = await Promise.all([
      getUserCreditBalance(current.authUser.id),
      supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("teacher_id", current.authUser.id)
        .eq("status", "requested"),
    ]);

    return {
      user: {
        id: current.authUser.id,
        email: current.authUser.email,
        fullName: current.profile.full_name ?? undefined,
        username: current.profile.username,
        isAdmin: current.role === "admin",
      },
      creditBalance,
      pendingBookingsCount: pendingResult.count ?? 0,
    };
  } catch {
    return { user: null, creditBalance: 0, pendingBookingsCount: 0 };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, creditBalance, pendingBookingsCount } = await getNavData();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Navbar
          user={user}
          creditBalance={creditBalance}
          pendingBookingsCount={pendingBookingsCount}
        />
        <main className="flex-1">{children}</main>
        <Footer />
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
