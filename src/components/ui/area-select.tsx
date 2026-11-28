"use client";

import * as React from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import type { Area } from "@/types/database";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface AreaSelectProps {
  areas: Area[];
  value: string;
  onChange: (areaId: string) => void;
  placeholder?: string;
  emptyLabel?: string;
  id?: string;
  className?: string;
}

export function AreaSelect({
  areas,
  value,
  onChange,
  placeholder = "Select an area (optional)",
  emptyLabel = "No area selected",
  id,
  className,
}: AreaSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedArea = areas.find((a) => a.id === value) ?? null;

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter(
      (a) =>
        a.name.toLowerCase().includes(q) || a.zone.toLowerCase().includes(q)
    );
  }, [areas, search]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, Area[]>();
    for (const area of filtered) {
      const list = map.get(area.zone) ?? [];
      list.push(area);
      map.set(area.zone, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground transition-colors hover:bg-secondary/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 outline-none"
      >
        <span className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className={cn(!selectedArea && "text-muted-foreground")}>
            {selectedArea ? `${selectedArea.name} (${selectedArea.zone})` : placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {selectedArea && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selected area"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="rounded p-0.5 text-foreground/60 hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-foreground/60" />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-60 rounded-xl border border-border bg-card p-2 shadow-lg"
        >
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-foreground/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search area or zone..."
              className="h-7 pl-8 text-xs"
              autoFocus
            />
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => {
                onChange("");
                setOpen(false);
                setSearch("");
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-secondary",
                !value && "bg-secondary font-medium"
              )}
            >
              <span>{emptyLabel}</span>
              {!value && <Check className="h-3.5 w-3.5 text-primary" />}
            </button>

            {grouped.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-foreground/60">
                No matching areas.
              </p>
            ) : (
              grouped.map(([zone, zoneAreas]) => (
                <div key={zone} className="pt-1">
                  <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground/55">
                    {zone}
                  </p>
                  {zoneAreas.map((area) => {
                    const isSelected = area.id === value;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(area.id);
                          setOpen(false);
                          setSearch("");
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary",
                          isSelected && "bg-secondary font-medium text-primary"
                        )}
                      >
                        <span>{area.name}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
