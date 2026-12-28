"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Plus, Search, Settings, SquareKanban, FolderOpen, Pencil, Trash2, Languages, ExternalLink } from "lucide-react";
import type { Group } from "@/lib/types";
import { useLang } from "@/components/providers";

export function Sidebar() {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { t, lang, setLang } = useLang();
  const { data: groups } = useQuery({
    queryKey: ["groups"],
    queryFn: () => fetch("/api/groups").then((r) => r.json()),
  });
  const { data: meta } = useQuery({
    queryKey: ["meta"],
    queryFn: () => fetch("/api/meta").then((r) => r.json()),
    staleTime: Infinity,
  });

  const addGroup = useMutation({
    mutationFn: () =>
      fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: lang === "en" ? "New group" : "Новая группа" }),
      }).then((r) => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["groups"] }),
  });

  const renameGroup = async (g: Group) => {
    const name = window.prompt(t("name"), g.name);
    if (!name) return;
    await fetch(`/api/groups/${g.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    queryClient.invalidateQueries({ queryKey: ["groups"] });
  };

  const recolorGroup = async (g: Group) => {
    const color = window.prompt(t("color"), g.color);
    if (!color) return;
    await fetch(`/api/groups/${g.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ color }),
    });
    queryClient.invalidateQueries({ queryKey: ["groups"] });
  };

  const deleteGroup = async (g: Group) => {
    if (!window.confirm(`${t("confirmDelete")} «${g.name}»?`)) return;
    await fetch(`/api/groups/${g.id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["groups"] });
  };

  const linkClass = (active: boolean) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      active ? "bg-indigo-600/20 text-indigo-300" : "text-[#9aa3b5] hover:bg-[#1e2433] hover:text-white"
    }`;

  return (
    <aside className="w-64 shrink-0 h-full flex flex-col border-r border-[#232b3d] bg-[#10141d]">
      <div className="px-4 py-4 border-b border-[#232b3d]">
        <div className="flex items-center gap-2 font-semibold text-white">
          <FolderOpen size={18} className="text-indigo-400" />
          {t("appName")}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <Link href="/board" className={linkClass(pathname === "/board")}>
          <SquareKanban size={16} />
          {t("board")}
        </Link>
        <Link href="/search" className={linkClass(pathname === "/search")}>
          <Search size={16} />
          {t("search")}
        </Link>
        <Link href="/" className={linkClass(pathname === "/")}>
          <LayoutDashboard size={16} />
          {t("allProjects")}
        </Link>

        <div className="pt-4 pb-1 px-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5b6474]">{t("groups")}</span>
          <button
            className="btn btn-ghost btn-icon"
            title={t("addGroup")}
            onClick={() => addGroup.mutate()}
          >
            <Plus size={14} />
          </button>
        </div>

        {(groups ?? []).map((g: Group) => {
          const active = pathname === `/?group=${g.id}` || pathname === `/group/${g.id}`;
          return (
            <div
              key={g.id}
              className={`group flex items-center gap-1 rounded-lg ${active ? "bg-indigo-600/20" : "hover:bg-[#1e2433]"}`}
            >
              <Link href={`/?group=${g.id}`} className={`${linkClass(active)} flex-1 min-w-0`}>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: g.color }}
                />
                <span className="truncate">{g.name}</span>
                <span className="ml-auto text-xs text-[#5b6474]">{g.project_count ?? 0}</span>
              </Link>
              <button
                className="btn btn-ghost btn-icon opacity-0 group-hover:opacity-100"
                title={t("edit")}
                onClick={() => renameGroup(g)}
              >
                <Pencil size={12} />
              </button>
              <button
                className="btn btn-ghost btn-icon opacity-0 group-hover:opacity-100"
                title={t("color")}
                onClick={() => recolorGroup(g)}
              >
                <span className="w-3 h-3 rounded-full border border-[#5b6474]" style={{ backgroundColor: g.color }} />
              </button>
              <button
                className="btn btn-ghost btn-icon opacity-0 group-hover:opacity-100 btn-danger"
                title={t("delete")}
                onClick={() => deleteGroup(g)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-[#232b3d] space-y-1">
        <Link href="/settings" className={linkClass(pathname === "/settings")}>
          <Settings size={16} />
          {t("settings")}
        </Link>
        <button
          className={`${linkClass(false)} w-full`}
          title={t("lang")}
          onClick={() => setLang(lang === "ru" ? "en" : "ru")}
        >
          <Languages size={16} />
          {lang === "ru" ? "English" : "Русский"}
        </button>
        {meta && (
          <a
            href={meta.repo}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-[#5b6474] hover:text-white transition-colors"
            title={t("about")}
          >
            <span>v{meta.version} · {t("aboutLink")}</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </aside>
  );
}