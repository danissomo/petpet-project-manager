"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, ExternalLink, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { Note } from "@/lib/types";
import { useLang } from "@/components/providers";

export function NotesPanel({ projectId }: { projectId: number }) {
  const queryClient = useQueryClient();
  const { t } = useLang();
  const { data: notes } = useQuery({
    queryKey: ["notes", projectId],
    queryFn: () =>
      fetch(`/api/notes?projectId=${projectId}`).then((r) => r.json() as Promise<Note[]>),
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ title: string; content: string } | null>(null);
  const [preview, setPreview] = useState(false);

  const { data: obsidian } = useQuery({
    queryKey: ["obsidian"],
    queryFn: () =>
      fetch("/api/obsidian").then((r) => r.json() as Promise<{ vault: string | null; configured: boolean }>),
  });

  const all = notes ?? [];
  const selected = all.find((n) => n.id === selectedId) ?? null;

  useEffect(() => {
    setDraft(selected ? { title: selected.title, content: selected.content } : null);
    setPreview(false);
  }, [selectedId, selected]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["notes", projectId] });

  const create = useMutation({
    mutationFn: () =>
      fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: projectId, title: t("addNote") }),
      }).then((r) => r.json() as Promise<Note>),
    onSuccess: (note) => {
      invalidate();
      setSelectedId(note.id);
    },
  });

  const save = useMutation({
    mutationFn: () =>
      fetch(`/api/notes/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      }).then((r) => r.json()),
    onSuccess: invalidate,
  });

  const remove = async () => {
    if (!selected || !window.confirm(t("confirmDelete"))) return;
    await fetch(`/api/notes/${selected.id}`, { method: "DELETE" });
    setSelectedId(null);
    invalidate();
  };

  const obsidianError = (j: { error?: string }) =>
    j.error === "vault_not_set" ? t("obsidianNotSet") : j.error ?? t("errorOccurred");

  const openObsidian = useMutation({
    mutationFn: (noteId: number) =>
      fetch("/api/obsidian/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
      }).then((r) => {
        if (!r.ok) return r.json().then((j: { error?: string }) => Promise.reject(new Error(obsidianError(j))));
        return r.json();
      }),
    onError: (e: Error) => window.alert(e.message),
  });

  const exportObsidian = useMutation({
    mutationFn: () =>
      fetch("/api/obsidian/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      }).then((r) => {
        if (!r.ok) return r.json().then((j: { error?: string }) => Promise.reject(new Error(obsidianError(j))));
        return r.json() as Promise<{ exported: number }>;
      }),
    onSuccess: (j) => window.alert(`${t("obsidianExported")}: ${j.exported}`),
    onError: (e: Error) => window.alert(e.message),
  });

  return (
    <div className="flex gap-4 items-start">
      <div className="w-72 shrink-0 space-y-2">
        <button className="btn btn-primary w-full justify-center" onClick={() => create.mutate()}>
          <Plus size={14} />
          {t("addNote")}
        </button>
        {all.length === 0 && (
          <div className="surface p-4 text-center text-xs text-[#5b6474]">{t("emptyNotes")}</div>
        )}
        {all.map((n) => (
          <button
            key={n.id}
            className={`surface w-full text-left p-3 ${selectedId === n.id ? "!border-indigo-500" : ""}`}
            onClick={() => setSelectedId(n.id)}
          >
            <div className="text-sm text-[#e6e8ee] truncate">{n.title || "(untitled)"}</div>
            <div className="text-[11px] text-[#5b6474] mt-1">{n.updated_at} UTC</div>
          </button>
        ))}
      </div>

      <div className="surface flex-1 p-4 space-y-3">
        {draft ? (
          <>
            <div className="flex items-center gap-2">
              <input
                className="input font-semibold"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
              <button
                className="btn shrink-0"
                title={preview ? "Редактировать" : "Предпросмотр"}
                onClick={() => setPreview((p) => !p)}
              >
                {preview ? <Pencil size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {preview ? (
              <div
                className="markdown-preview min-h-40 p-3 surface text-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft.content}</ReactMarkdown>
              </div>
            ) : (
              <textarea
                className="input min-h-64 font-mono text-xs"
                placeholder="Markdown…"
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              />
            )}
            <div className="flex gap-2 flex-wrap">
              <button className="btn btn-primary" disabled={save.isPending} onClick={() => save.mutate()}>
                {t("save")}
              </button>
              {obsidian?.configured && selected && (
                <>
                  <button
                    className="btn"
                    disabled={openObsidian.isPending}
                    title={obsidian.vault ?? undefined}
                    onClick={() => openObsidian.mutate(selected.id)}
                  >
                    <ExternalLink size={14} />
                    {t("openInObsidian")}
                  </button>
                  <button
                    className="btn"
                    disabled={exportObsidian.isPending}
                    title={obsidian.vault ?? undefined}
                    onClick={() => exportObsidian.mutate()}
                  >
                    <RefreshCw size={14} />
                    {t("exportToObsidian")}
                  </button>
                </>
              )}
              <button className="btn btn-danger" onClick={remove}>
                <Trash2 size={14} />
                {t("delete")}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center text-sm text-[#5b6474] py-10">
            {t("notes")}
          </div>
        )}
      </div>
    </div>
  );
}