import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
      <Card className="w-full p-6">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            404
          </p>
          <CardTitle className="text-2xl">Page not found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-foreground/80">
            We couldn&apos;t find the page you were looking for. It may have moved or no longer exists.
          </p>
          <Link href="/" className="no-underline">
            <Button>Back to home</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
