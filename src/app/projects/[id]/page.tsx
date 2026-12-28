"use client";

import { Suspense, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Code,
  FolderGit2,
  FolderOpen,
  Globe,
  ListTodo,
  SquareKanban,
  StickyNote,
  Terminal,
  Trash2,
  FileText,
  BookOpen,
} from "lucide-react";
import { IssuesPanel } from "@/components/issues-panel";
import { NotesPanel } from "@/components/notes-panel";
import { KanbanBoard } from "@/components/kanban";
import { ReadmePanel } from "@/components/readme-panel";
import { FilesPanel } from "@/components/files-panel";
import { useLang } from "@/components/providers";
import type { Launcher, Project } from "@/lib/types";

type Tab = "board" | "issues" | "notes" | "readme" | "files";

export default function ProjectPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5b6474]">…</div>}>
      <ProjectPageInner />
    </Suspense>
  );
}

function ProjectPageInner() {
  const params = useParams<{ id: string }>();
  const projectId = Number(params.id);
  const [tab, setTab] = useState<Tab>("board");
  const queryClient = useQueryClient();
  const { t } = useLang();

  const tabs: { id: Tab; title: string; icon: typeof ListTodo }[] = [
    { id: "board", title: t("kanban"), icon: SquareKanban },
    { id: "issues", title: t("issues"), icon: ListTodo },
    { id: "notes", title: t("notes"), icon: StickyNote },
    { id: "readme", title: t("readme"), icon: BookOpen },
    { id: "files", title: t("files"), icon: FileText },
  ];

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetch(`/api/projects/${projectId}`).then((r) => r.json() as Promise<Project>),
  });
  const { data: launchersData } = useQuery({
    queryKey: ["launchers"],
    queryFn: () => fetch("/api/launchers").then((r) => r.json()) as Promise<{ launchers: Launcher[] }>,
  });

  const launch = useMutation({
    mutationFn: (payload: { kind: "editor" | "browser" | "terminal" | "files"; launcherId?: string }) =>
      fetch(`/api/projects/${projectId}/launch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => {
        if (!r.ok) return r.json().then((j) => Promise.reject(new Error(j.error ?? t("errorOccurred"))));
        return r.json();
      }),
    onError: (e: Error) => window.alert(e.message),
  });

  const deleteProject = async () => {
    if (!project) return;
    if (!window.confirm(`${t("confirmDelete")} «${project.name}» (${t("files")} — на диске останутся)`)) return;
    await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  if (!project) {
    return <div className="p-6 text-sm text-[#5b6474]">…</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <div className="surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-white truncate">{project.name}</h1>
              {project.git_url && (
                <span className="badge bg-emerald-600/15 text-emerald-400" title={project.git_url}>
                  <FolderGit2 size={11} /> git
                </span>
              )}
            </div>
            <div className="text-xs text-[#5b6474] font-mono truncate mt-1" title={project.path}>
              {project.path}
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(launchersData?.launchers ?? []).map((l) => (
              <button
                key={l.id}
                className="btn"
                title={`Open in ${l.name}`}
                onClick={() => launch.mutate({ kind: "editor", launcherId: l.id })}
              >
                <Code size={14} />
                {l.name}
              </button>
            ))}
            <button
              className="btn"
              title={t("openTerminal")}
              onClick={() => launch.mutate({ kind: "terminal" })}
            >
              <Terminal size={14} />
              {t("terminalShort")}
            </button>
            <button
              className="btn"
              title={t("openFileManager")}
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
            <button className="btn btn-ghost btn-danger" title={t("delete")} onClick={deleteProject}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="flex gap-1 border-t border-[#232b3d] pt-3">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              className={`btn ${tab === tb.id ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setTab(tb.id)}
            >
              <tb.icon size={14} />
              {tb.title}
            </button>
          ))}
        </div>
      </div>

      {tab === "board" && <KanbanBoard projectId={projectId} />}
      {tab === "issues" && <IssuesPanel projectId={projectId} />}
      {tab === "notes" && <NotesPanel projectId={projectId} />}
      {tab === "readme" && <ReadmePanel projectId={projectId} />}
      {tab === "files" && <FilesPanel projectId={projectId} />}
    </div>
  );
}