"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AreaSelect } from "@/components/ui/area-select";
import type { Area, Skill } from "@/types/database";

interface BrowseFiltersProps {
  categories: string[];
  skills: Skill[];
  areas: Area[];
  defaultQ: string;
  defaultCategory: string;
  defaultSkill: string;
  defaultArea: string;
  defaultSort: string;
}

export function BrowseFilters({
  categories,
  skills,
  areas,
  defaultQ,
  defaultCategory,
  defaultSkill,
  defaultArea,
  defaultSort,
}: BrowseFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = React.useState(defaultQ);
  const [category, setCategory] = React.useState(defaultCategory || "all");
  const [skill, setSkill] = React.useState(defaultSkill || "all");
  const [area, setArea] = React.useState(defaultArea || "");
  const [sort, setSort] = React.useState(defaultSort || "newest");

  function navigate(overrides: Record<string, string>) {
    const params = new URLSearchParams();
    const vals = { q, category, skill, area, sort, ...overrides };
    if (vals.q) params.set("q", vals.q);
    if (vals.category && vals.category !== "all") params.set("category", vals.category);
    if (vals.skill && vals.skill !== "all") params.set("skill", vals.skill);
    if (vals.area) params.set("area", vals.area);
    if (vals.sort && vals.sort !== "newest") params.set("sort", vals.sort);
    router.push(`${pathname}?${params.toString()}`);
  }

  const debouncedQ = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function handleSearch(val: string) {
    setQ(val);
    clearTimeout(debouncedQ.current);
    debouncedQ.current = setTimeout(() => navigate({ q: val }), 400);
  }

  const filteredSkills =
    category && category !== "all"
      ? skills.filter((s) => s.category === category)
      : skills;

  return (
    <div className="flex flex-wrap gap-3">
      <div className="relative min-w-48 flex-1">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
        <Input
          value={q}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search offerings..."
          className="pl-9"
          aria-label="Search offerings"
        />
      </div>

      <Select
        value={category}
        onValueChange={(val) => {
          const nextCat = val ?? "all";
          setCategory(nextCat);
          setSkill("all");
          navigate({ category: nextCat, skill: "" });
        }}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="All categories" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={skill}
        onValueChange={(val) => {
          const nextSkill = val ?? "all";
          setSkill(nextSkill);
          navigate({ skill: nextSkill });
        }}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="All skills" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All skills</SelectItem>
          {filteredSkills.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <AreaSelect
        areas={areas}
        value={area}
        onChange={(nextArea) => {
          setArea(nextArea);
          navigate({ area: nextArea });
        }}
        placeholder="All areas"
        emptyLabel="All areas"
        className="w-52"
      />

      <Select
        value={sort}
        onValueChange={(val) => {
          const nextSort = val ?? "newest";
          setSort(nextSort);
          navigate({ sort: nextSort });
        }}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="newest">Newest</SelectItem>
          <SelectItem value="rated">Top rated</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
