import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/50 bg-card/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-foreground/80 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1">
          <span className="font-heading text-base font-semibold text-foreground">
            SkillSwap
          </span>
          <p className="text-xs text-foreground/75">
            A student-led time bank for skills. Free, calm, and community-powered.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <Link href="/browse" className="text-foreground/80 hover:text-primary">
            Browse skills
          </Link>
          <Link href="/how-it-works" className="text-foreground/80 hover:text-primary">
            How it works
          </Link>
          <Link href="/signup" className="text-foreground/80 hover:text-primary">
            Join SkillSwap
          </Link>
        </div>
      </div>
    </footer>
  );
}
