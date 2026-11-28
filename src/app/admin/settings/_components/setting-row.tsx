"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { updateSettingsAction } from "../actions";

interface SettingRowProps {
  settingKey: string;
  currentValue: number;
  description: string | null;
  label: string;
}

export function SettingRow({
  settingKey,
  currentValue,
  description,
  label,
}: SettingRowProps) {
  const [value, setValue] = useState(String(currentValue));
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const parsed = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 0) {
      toast.error("Value must be a non-negative integer.");
      return;
    }
    startTransition(async () => {
      const result = await updateSettingsAction(settingKey, parsed);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`${label} updated.`);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:gap-4">
      <div className="flex-1 space-y-1">
        <Label htmlFor={`setting-${settingKey}`}>{label}</Label>
        {description && (
          <p className="text-xs text-foreground/60">{description}</p>
        )}
        <Input
          id={`setting-${settingKey}`}
          type="number"
          min={0}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="max-w-[120px]"
        />
      </div>
      <Button size="sm" onClick={handleSave} disabled={isPending}>
        {isPending ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}
