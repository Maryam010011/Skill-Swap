"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Please enter your password"),
});

type LoginValues = z.infer<typeof loginSchema>;

function getSafeNextPath(nextParam: string | null): string | null {
  if (!nextParam) return null;
  if (nextParam.startsWith("/") && !nextParam.startsWith("//")) {
    return nextParam;
  }
  return null;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bannedFlag = searchParams.get("banned") === "1";
  const safeNext = getSafeNextPath(searchParams.get("next"));

  const [serverError, setServerError] = React.useState<string | null>(
    bannedFlag
      ? "Your account has been suspended and cannot sign in."
      : null
  );

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error || !data.user) {
      const msg = "Invalid email or password. Please check and try again.";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_banned, onboarded, role")
      .eq("id", data.user.id)
      .single();

    if (profile?.is_banned) {
      await supabase.auth.signOut();
      const msg = "Your account has been suspended and cannot sign in.";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    toast.success("Welcome back!");

    if (!profile?.onboarded) {
      router.push("/onboarding");
    } else if (safeNext) {
      router.push(safeNext);
    } else if (profile.role === "admin") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription className="text-foreground/75">
          Sign in to your SkillSwap account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive bg-destructive/20 px-3 py-2 text-sm text-foreground"
              >
                {serverError}
              </div>
            )}

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </Form>

        <p className="mt-5 text-center text-sm text-foreground/80">
          New to SkillSwap?{" "}
          <Link href="/signup" className="font-medium">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <React.Suspense
        fallback={
          <Card className="p-6 text-sm text-foreground/75">Loading...</Card>
        }
      >
        <LoginForm />
      </React.Suspense>
    </div>
  );
}
