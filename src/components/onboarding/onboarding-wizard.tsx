"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Area, Profile, ProfilePrivate, Skill, SkillLevel } from "@/types/database";
import { AreaSelect } from "@/components/ui/area-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OnboardingWizardProps {
  profile: Profile;
  privateData: ProfilePrivate | null;
  skills: Skill[];
  areas: Area[];
  initialTeach: Array<{ skill_id: string; level: SkillLevel | null }>;
  initialLearn: Array<{ skill_id: string; level: SkillLevel | null }>;
}

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;
const LEVELS: SkillLevel[] = ["Beginner", "Intermediate", "Advanced"];

export function OnboardingWizard({
  profile,
  privateData,
  skills,
  areas,
  initialTeach,
  initialLearn,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2>(1);

  // Step 1 state
  const [username, setUsername] = React.useState(profile.username);
  const [usernameStatus, setUsernameStatus] = React.useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("available");
  const [bio, setBio] = React.useState(profile.bio ?? "");
  const [areaId, setAreaId] = React.useState(profile.area_id ?? "");
  const [phone, setPhone] = React.useState(privateData?.phone ?? "");
  const [contactNote, setContactNote] = React.useState(
    privateData?.contact_note ?? ""
  );

  // Step 2 state
  const [teachMap, setTeachMap] = React.useState<Record<string, SkillLevel | "">>(
    () =>
      Object.fromEntries(
        initialTeach.map((item) => [item.skill_id, item.level ?? ""])
      )
  );
  const [learnMap, setLearnMap] = React.useState<Record<string, SkillLevel | "">>(
    () =>
      Object.fromEntries(
        initialLearn.map((item) => [item.skill_id, item.level ?? ""])
      )
  );
  const [teachSearch, setTeachSearch] = React.useState("");
  const [learnSearch, setLearnSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Live username availability check — derive synchronous status first, then async
  const clean = username.trim().toLowerCase();
  const syncStatus: typeof usernameStatus = !USERNAME_REGEX.test(clean)
    ? "invalid"
    : clean === profile.username
    ? "available"
    : usernameStatus;

  React.useEffect(() => {
    if (!USERNAME_REGEX.test(clean) || clean === profile.username) return;

    const timer = setTimeout(async () => {
      setUsernameStatus("checking");
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", clean)
        .neq("id", profile.id)
        .maybeSingle();

      setUsernameStatus(data ? "taken" : "available");
    }, 350);

    return () => clearTimeout(timer);
  }, [clean, profile.id, profile.username]);

  function handleNextStep() {
    const cleanUsername = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(cleanUsername)) {
      toast.error(
        "Username must be 3–24 characters using lowercase letters, numbers, and underscores only."
      );
      return;
    }
    if (syncStatus === "taken") {
      toast.error("That username is already taken. Please choose another.");
      return;
    }
    if (bio.length > 300) {
      toast.error("Bio must be 300 characters or fewer.");
      return;
    }
    setUsername(cleanUsername);
    setStep(2);
  }

  function toggleSkill(
    kind: "teach" | "learn",
    skillId: string
  ) {
    const setter = kind === "teach" ? setTeachMap : setLearnMap;
    setter((prev) => {
      const next = { ...prev };
      if (skillId in next) {
        delete next[skillId];
      } else {
        next[skillId] = "";
      }
      return next;
    });
  }

  function setSkillLevel(
    kind: "teach" | "learn",
    skillId: string,
    level: string
  ) {
    const setter = kind === "teach" ? setTeachMap : setLearnMap;
    setter((prev) => ({
      ...prev,
      [skillId]: level === "none" ? "" : (level as SkillLevel),
    }));
  }

  async function handleFinish() {
    const teachIds = Object.keys(teachMap);
    const learnIds = Object.keys(learnMap);

    if (teachIds.length === 0) {
      toast.error("Please select at least 1 skill you can teach.");
      return;
    }
    if (learnIds.length === 0) {
      toast.error("Please select at least 1 skill you want to learn.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      // 1. Update public profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          username: username.trim().toLowerCase(),
          bio: bio.trim() || null,
          area_id: areaId || null,
          onboarded: true,
        })
        .eq("id", profile.id);

      if (profileError) {
        toast.error(profileError.message);
        return;
      }

      // 2. Update private contact details
      const { error: privateError } = await supabase
        .from("profile_private")
        .update({
          phone: phone.trim() || null,
          contact_note: contactNote.trim() || null,
        })
        .eq("user_id", profile.id);

      if (privateError) {
        toast.error(privateError.message);
        return;
      }

      // 3. Replace user_skills
      const { error: deleteError } = await supabase
        .from("user_skills")
        .delete()
        .eq("user_id", profile.id);

      if (deleteError) {
        toast.error(deleteError.message);
        return;
      }

      const rows = [
        ...teachIds.map((skillId) => ({
          user_id: profile.id,
          skill_id: skillId,
          kind: "teach" as const,
          level: teachMap[skillId] || null,
        })),
        ...learnIds.map((skillId) => ({
          user_id: profile.id,
          skill_id: skillId,
          kind: "learn" as const,
          level: learnMap[skillId] || null,
        })),
      ];

      const { error: insertError } = await supabase
        .from("user_skills")
        .insert(rows);

      if (insertError) {
        toast.error(insertError.message);
        return;
      }

      toast.success("Welcome to SkillSwap! Your profile is ready.");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const filteredTeach = skills.filter(
    (s) =>
      s.name.toLowerCase().includes(teachSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(teachSearch.toLowerCase())
  );
  const filteredLearn = skills.filter(
    (s) =>
      s.name.toLowerCase().includes(learnSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(learnSearch.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Progress indicator */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Step {step} of 2
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">
            {step === 1 ? "Set up your profile" : "Choose your skills"}
          </h1>
        </div>
        <div className="flex items-center gap-2" aria-label="Onboarding progress">
          <span
            className={`h-2.5 w-10 rounded-full ${
              step >= 1 ? "bg-primary" : "bg-muted/40"
            }`}
          />
          <span
            className={`h-2.5 w-10 rounded-full ${
              step >= 2 ? "bg-primary" : "bg-muted/40"
            }`}
          />
        </div>
      </div>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">About you</CardTitle>
            <CardDescription className="text-foreground/75">
              Choose how you appear on SkillSwap. Your contact details stay private.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="onboard-username">Username</Label>
              <Input
                id="onboard-username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="alex_codes"
                maxLength={24}
              />
              <div className="flex items-center justify-between text-xs">
                <span className="text-foreground/75">
                  Lowercase letters, numbers, and underscores only (3–24 chars).
                </span>
                {syncStatus === "checking" && (
                  <span className="text-foreground/75">Checking...</span>
                )}
                {syncStatus === "available" && (
                  <span className="font-medium text-primary">Available</span>
                )}
                {syncStatus === "taken" && (
                  <span className="rounded bg-destructive/20 px-1.5 py-0.5 font-medium text-foreground">
                    Already taken
                  </span>
                )}
                {syncStatus === "invalid" && (
                  <span className="rounded bg-destructive/20 px-1.5 py-0.5 font-medium text-foreground">
                    Invalid format
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="onboard-bio">Short bio (optional)</Label>
                <span className="text-xs text-foreground/70">
                  {bio.length}/300
                </span>
              </div>
              <Textarea
                id="onboard-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Tell members what you enjoy teaching or learning..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="onboard-area">Area / Sector (optional)</Label>
              <AreaSelect
                id="onboard-area"
                areas={areas}
                value={areaId}
                onChange={setAreaId}
                placeholder="Select your area in Islamabad / Rawalpindi"
                emptyLabel="Prefer not to say"
              />
              <p className="text-xs text-foreground/70">
                Only the area name is shown publicly — never a street address.
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-secondary/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Private contact details (never shown publicly)</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="onboard-phone">Phone (optional)</Label>
                  <Input
                    id="onboard-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 012 3456"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="onboard-contact-note">
                    Contact note (optional)
                  </Label>
                  <Input
                    id="onboard-contact-note"
                    value={contactNote}
                    onChange={(e) => setContactNote(e.target.value)}
                    placeholder="Best reached after 4pm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleNextStep}
                disabled={
                  syncStatus === "checking" ||
                  syncStatus === "taken" ||
                  syncStatus === "invalid"
                }
              >
                Continue to skills
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Skills I can teach */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-xl">Skills I can teach</CardTitle>
                  <CardDescription className="text-foreground/75">
                    Select at least 1 skill you can help others learn.
                  </CardDescription>
                </div>
                <Badge className="bg-highlight text-foreground">
                  {Object.keys(teachMap).length} selected
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
                <Input
                  value={teachSearch}
                  onChange={(e) => setTeachSearch(e.target.value)}
                  placeholder="Search skills or categories..."
                  className="pl-9"
                  aria-label="Search skills you can teach"
                />
              </div>

              <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredTeach.map((skill) => {
                  const selected = skill.id in teachMap;
                  return (
                    <div
                      key={skill.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                        selected
                          ? "border-primary bg-secondary"
                          : "border-border/50 bg-card hover:bg-secondary/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSkill("teach", skill.id)}
                        className="flex flex-1 items-center gap-2 text-left text-sm"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate font-medium">
                          {skill.name}
                        </span>
                      </button>

                      {selected && (
                        <Select
                          value={teachMap[skill.id] || "none"}
                          onValueChange={(val) =>
                            setSkillLevel("teach", skill.id, val ?? "none")
                          }
                        >
                          <SelectTrigger className="h-7 w-28 text-xs">
                            <SelectValue placeholder="Level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Any level</SelectItem>
                            {LEVELS.map((lvl) => (
                              <SelectItem key={lvl} value={lvl}>
                                {lvl}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Skills I want to learn */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-xl">Skills I want to learn</CardTitle>
                  <CardDescription className="text-foreground/75">
                    Select at least 1 skill you are curious to learn.
                  </CardDescription>
                </div>
                <Badge className="bg-highlight text-foreground">
                  {Object.keys(learnMap).length} selected
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
                <Input
                  value={learnSearch}
                  onChange={(e) => setLearnSearch(e.target.value)}
                  placeholder="Search skills or categories..."
                  className="pl-9"
                  aria-label="Search skills you want to learn"
                />
              </div>

              <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredLearn.map((skill) => {
                  const selected = skill.id in learnMap;
                  return (
                    <div
                      key={skill.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                        selected
                          ? "border-primary bg-secondary"
                          : "border-border/50 bg-card hover:bg-secondary/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSkill("learn", skill.id)}
                        className="flex flex-1 items-center gap-2 text-left text-sm"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate font-medium">
                          {skill.name}
                        </span>
                      </button>

                      {selected && (
                        <Select
                          value={learnMap[skill.id] || "none"}
                          onValueChange={(val) =>
                            setSkillLevel("learn", skill.id, val ?? "none")
                          }
                        >
                          <SelectTrigger className="h-7 w-28 text-xs">
                            <SelectValue placeholder="Level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Any level</SelectItem>
                            {LEVELS.map((lvl) => (
                              <SelectItem key={lvl} value={lvl}>
                                {lvl}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(1)}
              disabled={saving}
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={() => void handleFinish()}
              disabled={saving}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? "Saving..." : "Finish setup"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
