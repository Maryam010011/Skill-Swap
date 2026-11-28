"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Skill } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const offeringSchema = z.object({
  skillId: z.string().uuid("Please select a skill"),
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(100, "Title must be 100 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer")
    .optional(),
  durationMinutes: z.enum(["30", "60", "90"], {
    message: "Please select a duration",
  }),
});

type OfferingValues = z.infer<typeof offeringSchema>;

interface OfferingFormProps {
  skills: Skill[];
  sessionCost: number;
  mode: "create" | "edit";
  offeringId?: string;
  defaultValues?: {
    skillId: string;
    title: string;
    description: string;
    durationMinutes: "30" | "60" | "90";
  };
}

export function OfferingForm({
  skills,
  sessionCost,
  mode,
  offeringId,
  defaultValues,
}: OfferingFormProps) {
  const router = useRouter();

  const form = useForm<OfferingValues>({
    resolver: zodResolver(offeringSchema),
    defaultValues: defaultValues ?? {
      skillId: "",
      title: "",
      description: "",
      durationMinutes: "60",
    },
  });

  const categories = [...new Set(skills.map((s) => s.category))].sort();

  async function onSubmit(values: OfferingValues) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You must be signed in to create an offering.");
      return;
    }

    if (mode === "create") {
      const { error } = await supabase.from("offerings").insert({
        teacher_id: user.id,
        skill_id: values.skillId,
        title: values.title,
        description: values.description || null,
        duration_minutes: parseInt(values.durationMinutes, 10),
        status: "active",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Offering created!");
      router.push("/dashboard");
      router.refresh();
    } else {
      const { error } = await supabase
        .from("offerings")
        .update({
          skill_id: values.skillId,
          title: values.title,
          description: values.description || null,
          duration_minutes: parseInt(values.durationMinutes, 10),
        })
        .eq("id", offeringId!);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Offering updated!");
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="skillId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Skill</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a skill you will teach" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((cat) => (
                    <React.Fragment key={cat}>
                      <div className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {cat}
                      </div>
                      {skills
                        .filter((s) => s.category === cat)
                        .map((skill) => (
                          <SelectItem key={skill.id} value={skill.id}>
                            {skill.name}
                          </SelectItem>
                        ))}
                    </React.Fragment>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Intro to Python for beginners"
                  maxLength={100}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {field.value.length}/100 — a short, clear description of what you&apos;ll cover.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (optional)</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  placeholder="What will you cover? Who is this for? What should the learner prepare?"
                  maxLength={1000}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {(field.value ?? "").length}/1000
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="durationMinutes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Session duration</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Each booking costs the learner{" "}
                <strong>
                  {sessionCost} {sessionCost === 1 ? "credit" : "credits"}
                </strong>{" "}
                regardless of duration.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={form.formState.isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? "Saving..."
              : mode === "create"
              ? "Create offering"
              : "Save changes"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
