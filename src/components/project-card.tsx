"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Code, FolderGit2, FolderOpen, Globe, Pencil, Terminal, Trash2 } from "lucide-react";
import type { Group, Launcher, Project } from "@/lib/types";
import { useLang } from "@/components/providers";

export function ProjectCard({
  project,
  launchers,
  groups,
}: {
  project: Project;
  launchers: Launcher[];
  groups: Group[];
}) {
  const queryClient = useQueryClient();
  const { t } = useLang();

  const launch = useMutation({
    mutationFn: (payload: { kind: "editor" | "browser" | "terminal" | "files"; launcherId?: string }) =>
      fetch(`/api/projects/${project.id}/launch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => {
        if (!r.ok) return r.json().then((j) => Promise.reject(new Error(j.error ?? t("errorOccurred"))));
        return r.json();
      }),
    onError: (e: Error) => window.alert(e.message),
  });

  const rename = async () => {
    const name = window.prompt(t("name"), project.name);
    if (!name) return;
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const moveToGroup = async (groupId: string) => {
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group_id: groupId === "" ? null : Number(groupId) }),
    });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const remove = async () => {
    if (!window.confirm(`${t("confirmDelete")} «${project.name}» (${t("files")} — на диске останутся)`)) return;
    await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const group = groups.find((g) => g.id === project.group_id);

  return (
    <div className="surface p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/projects/${project.id}`} className="min-w-0">
          <div className="flex items-center gap-2 font-semibold text-white hover:text-indigo-300">
            {group && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: group.color }}
              />
            )}
            <span className="truncate">{project.name}</span>
          </div>
          <div className="text-xs text-[#5b6474] truncate mt-1 font-mono" title={project.path}>
            {project.path}
          </div>
        </Link>
        {project.git_url && (
          <span className="badge bg-emerald-600/15 text-emerald-400 shrink-0" title={project.git_url}>
            <FolderGit2 size={11} /> git
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {launchers.map((l) => (
          <button
            key={l.id}
            className="btn"
            title={`Open in ${l.name}`}
            disabled={launch.isPending}
            onClick={() => launch.mutate({ kind: "editor", launcherId: l.id })}
          >
            <Code size={14} />
            {l.name}
          </button>
        ))}
        <button
          className="btn"
          title={t("openTerminal")}
          disabled={launch.isPending}
          onClick={() => launch.mutate({ kind: "terminal" })}
        >
          <Terminal size={14} />
          {t("terminalShort")}
        </button>
        <button
          className="btn"
          title={t("openFileManager")}
          disabled={launch.isPending}
          onClick={() => launch.mutate({ kind: "files" })}
        >
          <FolderOpen size={14} />
          {t("filesShort")}
        </button>
        {project.git_url && (
          <button
            className="btn btn-primary"
            title={`${t("openBrowser")}: ${project.git_url}`}
            onClick={() => launch.mutate({ kind: "browser" })}
          >
            <Globe size={14} />
            {t("repository")}
          </button>
        )}
        <div className="ml-auto flex items-center gap-1">
          <select
            className="input !w-auto text-xs"
            value={project.group_id ?? ""}
            onChange={(e) => moveToGroup(e.target.value)}
            title={t("group")}
          >
            <option value="">{t("ungrouped")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost btn-icon" title={t("edit")} onClick={rename}>
            <Pencil size={13} />
          </button>
          <button className="btn btn-ghost btn-icon btn-danger" title={t("delete")} onClick={remove}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}