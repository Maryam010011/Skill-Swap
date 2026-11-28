import type { Metadata } from "next";
import Link from "next/link";
import { getAppSettings } from "@/lib/credits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "How It Works — SkillSwap",
  description:
    "Learn how SkillSwap's free time-bank credits, escrow protection, and 1-on-1 session rooms work.",
};

export default async function HowItWorksPage() {
  const settings = await getAppSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold sm:text-4xl">
          How SkillSwap works
        </h1>
        <p className="text-foreground/80">
          A simple, fair time bank where everyone&apos;s hour is valued equally
          — with zero money involved.
        </p>
      </div>

      {/* 3 steps */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">1. Teach a skill</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground/80">
            Post an offering in a skill you know. You don&apos;t need to be a
            certified expert—just willing to help someone learn.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">2. Earn credits</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground/80">
            Each session is {settings.session_cost}{" "}
            {settings.session_cost === 1 ? "credit" : "credits"}. When both
            participants confirm completion, the credit is released to the
            teacher.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">3. Learn something new</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground/80">
            Use your credits to request 1-on-1 sessions from other members,
            meet in the private session room, and leave a review.
          </CardContent>
        </Card>
      </div>

      {/* Credit rules & Session flow */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Credit rules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-foreground/85">
            <p>
              <strong>Welcome bonus:</strong> +{settings.welcome_bonus}{" "}
              {settings.welcome_bonus === 1 ? "credit" : "credits"} when you
              sign up.
            </p>
            <p>
              <strong>Daily top-up:</strong> +{settings.daily_bonus}{" "}
              {settings.daily_bonus === 1 ? "credit" : "credits"} on your first
              daily dashboard visit whenever your balance is below{" "}
              {settings.daily_cap}.
            </p>
            <p>
              <strong>Session cost:</strong> {settings.session_cost}{" "}
              {settings.session_cost === 1 ? "credit" : "credits"} per session,
              held in escrow on request.
            </p>
            <p>
              <strong>No expiration:</strong> Earned credits never expire.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Session flow</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-foreground/85">
            <p>1. Learner requests a booking (credit held in escrow).</p>
            <p>2. Teacher accepts and a private Jitsi room is created.</p>
            <p>3. Both meet in the Session Room (live chat + video link).</p>
            <p>
              4. Both click <strong>Mark as completed</strong> → credit released
              to the teacher, and both can leave a 1–5 star rating.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* FAQ */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Frequently asked questions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div>
            <h2 className="font-heading text-base font-semibold">Is it free?</h2>
            <p className="mt-1 text-foreground/80">
              Yes, 100% free. SkillSwap is a student-led Millennium Fellowship
              project with no fees, subscriptions, or paid tiers.
            </p>
          </div>
          <div>
            <h2 className="font-heading text-base font-semibold">
              Can I lose credits?
            </h2>
            <p className="mt-1 text-foreground/80">
              No. If a teacher declines your request or either person cancels
              before completion, your {settings.session_cost}{" "}
              {settings.session_cost === 1 ? "credit is" : "credits are"}{" "}
              refunded automatically.
            </p>
          </div>
          <div>
            <h2 className="font-heading text-base font-semibold">
              What if someone does not show up?
            </h2>
            <p className="mt-1 text-foreground/80">
              Do not mark the session as completed. Instead, click{" "}
              <strong>Report a problem</strong> on the booking or inside the
              session room so an admin can review and refund or release the
              credit fairly.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/signup" className="no-underline">
          <Button>Join SkillSwap</Button>
        </Link>
        <Link href="/browse" className="no-underline">
          <Button variant="outline">Browse skills</Button>
        </Link>
      </div>
    </div>
  );
}
