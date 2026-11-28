"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Area, Profile, ProfilePrivate } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AreaSelect } from "@/components/ui/area-select";

interface ProfileSettingsFormProps {
  profile: Profile;
  privateData: ProfilePrivate | null;
  areas: Area[];
}

export function ProfileSettingsForm({
  profile,
  privateData,
  areas,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(profile.full_name ?? "");
  const [bio, setBio] = React.useState(profile.bio ?? "");
  const [areaId, setAreaId] = React.useState(profile.area_id ?? "");
  const [phone, setPhone] = React.useState(privateData?.phone ?? "");
  const [contactNote, setContactNote] = React.useState(
    privateData?.contact_note ?? ""
  );
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bio.length > 300) {
      toast.error("Bio must be 300 characters or fewer.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          bio: bio.trim() || null,
          area_id: areaId || null,
        })
        .eq("id", profile.id);

      if (profileError) {
        toast.error(profileError.message);
        return;
      }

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

      toast.success("Profile settings saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Public profile</CardTitle>
          <CardDescription className="text-foreground/75">
            Update how other SkillSwap members see you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="settings-username">Username</Label>
            <Input
              id="settings-username"
              value={`@${profile.username}`}
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="settings-full-name">Full name</Label>
            <Input
              id="settings-full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="settings-bio">Short bio (optional)</Label>
              <span className="text-xs text-foreground/70">
                {bio.length}/300
              </span>
            </div>
            <Textarea
              id="settings-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Tell members what you enjoy teaching or learning..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="settings-area">Area / Sector (optional)</Label>
            <AreaSelect
              id="settings-area"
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
            Private contact details
          </CardTitle>
          <CardDescription className="text-foreground/75">
            Never shown publicly on your profile or offerings.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="settings-phone">Phone (optional)</Label>
            <Input
              id="settings-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 0000000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-contact-note">
              Contact note (optional)
            </Label>
            <Input
              id="settings-contact-note"
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              placeholder="Best reached after 4pm"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
