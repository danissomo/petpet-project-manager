"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FileText, FolderOpen, ListTodo, SquareKanban, StickyNote } from "lucide-react";
import { useLang } from "@/components/providers";
import type { Group } from "@/lib/types";

interface SearchResult {
  type: "projects" | "issues" | "notes" | "cards";
  id: number;
  title: string;
  subtitle: string;
  project_id: number;
}

const TYPE_ICONS: Record<SearchResult["type"], typeof FolderOpen> = {
  projects: FolderOpen,
  issues: ListTodo,
  notes: StickyNote,
  cards: SquareKanban,
};

const TYPE_LINKS: Record<SearchResult["type"], (id: number) => string> = {
  projects: (id) => `/projects/${id}`,
  issues: (id) => `/projects/${id}?tab=issues`,
  notes: (id) => `/projects/${id}?tab=notes`,
  cards: (id) => `/projects/${id}?tab=board`,
};

function SearchPage() {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [groupId, setGroupId] = useState("");

  const { data: groups } = useQuery({
    queryKey: ["groups"],
    queryFn: () => fetch("/api/groups").then((r) => r.json()) as Promise<Group[]>,
  });

  const { data: results, isLoading } = useQuery({
    queryKey: ["search", q, type, groupId],
    enabled: q.trim().length >= 2,
    queryFn: () => {
      const params = new URLSearchParams({ q: q.trim() });
      if (type) params.set("type", type);
      if (groupId) params.set("groupId", groupId);
      return fetch(`/api/search?${params}`).then(
        (r) => r.json() as Promise<{ results: SearchResult[] }>
      );
    },
  });

  const typeOptions = [
    { id: "", label: t("allTypes") },
    { id: "projects", label: t("typeProjects") },
    { id: "issues", label: t("typeIssues") },
    { id: "notes", label: t("typeNotes") },
    { id: "cards", label: t("typeCards") },
  ];

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <h1 className="text-xl font-semibold text-white">{t("search")}</h1>
      <input
        className="input"
        placeholder={t("searchPlaceholder")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
      />
      <div className="flex gap-2 flex-wrap">
        <select className="input !w-auto text-sm" value={type} onChange={(e) => setType(e.target.value)}>
          {typeOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <select className="input !w-auto text-sm" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
          <option value="">{t("searchFilterGroup")}: {t("all")}</option>
          {(groups ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {q.trim().length >= 2 && (
        <div className="space-y-1.5">
          {isLoading && <div className="text-sm text-[#5b6474]">…</div>}
          {results?.results.length === 0 && !isLoading && (
            <div className="surface p-6 text-center text-sm text-[#5b6474]">{t("nothingFound")}</div>
          )}
          {(results?.results ?? []).map((r) => {
            const Icon = TYPE_ICONS[r.type];
            return (
              <Link
                key={`${r.type}-${r.id}`}
                href={TYPE_LINKS[r.type](r.project_id)}
                className="surface p-3 flex items-center gap-3 hover:border-indigo-500/50 transition-colors"
              >
                <Icon size={16} className="text-indigo-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-white truncate">{r.title}</div>
                  <div className="text-xs text-[#5b6474] truncate">{r.subtitle}</div>
                </div>
                <span className="badge bg-[#1e2433] text-[#9aa3b5] shrink-0">
                  {r.type === "projects" ? t("typeProjects") : r.type === "issues" ? t("typeIssues") : r.type === "notes" ? t("typeNotes") : t("typeCards")}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <SearchPage />
    </Suspense>
  );
}