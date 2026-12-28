"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import {
  COLUMNS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Issue,
  type IssuePriority,
  type IssueStatus,
} from "@/lib/types";
import { COLUMNS_EN, STATUS_LABELS_EN } from "@/lib/i18n";
import { useLang } from "@/components/providers";

const PRIORITY_STYLES: Record<IssuePriority, string> = {
  low: "bg-sky-600/15 text-sky-400",
  medium: "bg-amber-600/15 text-amber-400",
  high: "bg-red-600/15 text-red-400",
};

export function IssuesPanel({ projectId }: { projectId: number }) {
  const queryClient = useQueryClient();
  const { t, lang } = useLang();
  const statusLabels = lang === "en" ? STATUS_LABELS_EN : STATUS_LABELS;
  const columns = lang === "en" ? COLUMNS_EN : COLUMNS;
  const priorityLabels: Record<IssuePriority, string> = lang === "en"
    ? { low: "Low", medium: "Medium", high: "High" }
    : PRIORITY_LABELS;
  const { data: issues } = useQuery({
    queryKey: ["issues", projectId],
    queryFn: () =>
      fetch(`/api/issues?projectId=${projectId}`).then((r) => r.json() as Promise<Issue[]>),
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<IssuePriority>("medium");
  const [newDue, setNewDue] = useState("");

  const all = issues ?? [];
  const selected = all.find((i) => i.id === selectedId) ?? null;

  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    status: IssueStatus;
    priority: IssuePriority;
    due_date: string;
  } | null>(null);

  useEffect(() => {
    if (selected) {
      setDraft({
        title: selected.title,
        description: selected.description,
        status: selected.status,
        priority: selected.priority,
        due_date: selected.due_date ?? "",
      });
    } else {
      setDraft(null);
    }
  }, [selectedId, selected]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["issues", projectId] });
    queryClient.invalidateQueries({ queryKey: ["cards"] });
  };

  const create = useMutation({
    mutationFn: () =>
      fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          title: newTitle,
          priority: newPriority,
          due_date: newDue || null,
        }),
      }).then((r) => r.json() as Promise<Issue>),
    onSuccess: (issue) => {
      invalidate();
      setNewTitle("");
      setNewDue("");
      setSelectedId(issue.id);
    },
  });

  const save = useMutation({
    mutationFn: () =>
      fetch(`/api/issues/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft!.title,
          description: draft!.description,
          status: draft!.status,
          priority: draft!.priority,
          due_date: draft!.due_date || null,
        }),
      }).then((r) => r.json()),
    onSuccess: invalidate,
  });

  const remove = async () => {
    if (!selected || !window.confirm(t("confirmDelete"))) return;
    await fetch(`/api/issues/${selected.id}`, { method: "DELETE" });
    setSelectedId(null);
    invalidate();
};

  return (
    <div className="flex gap-4 items-start">
      <div className="w-80 shrink-0 space-y-3">
        <div className="surface p-3 space-y-2">
          <input
            className="input"
            placeholder={`${t("addIssue")}…`}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && newTitle.trim() && create.mutate()}
          />
          <div className="flex gap-1.5">
            <select
              className="input !w-auto"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as IssuePriority)}
            >
              {(["low", "medium", "high"] as IssuePriority[]).map((p) => (
                <option key={p} value={p}>
                  {priorityLabels[p]}
                </option>
              ))}
            </select>
            <input
              className="input !w-auto"
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              title={t("dueDate")}
            />
            <button
              className="btn btn-primary shrink-0"
              disabled={!newTitle.trim() || create.isPending}
              onClick={() => create.mutate()}
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className="space-y-1.5">
          {all.length === 0 && (
            <div className="surface p-4 text-center text-xs text-[#5b6474]">{t("emptyIssues")}</div>
          )}
          {all.map((i) => (
            <button
              key={i.id}
              className={`surface w-full text-left p-3 ${selectedId === i.id ? "!border-indigo-500" : ""}`}
              onClick={() => setSelectedId(i.id)}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-[#e6e8ee] truncate">{i.title}</span>
                <span className={`badge shrink-0 ${PRIORITY_STYLES[i.priority]}`}>
                  {priorityLabels[i.priority]}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[11px] text-[#5b6474]">
                <span>{statusLabels[i.status]}</span>
                {i.due_date && <span>· {i.due_date}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="surface flex-1 p-4 space-y-3">
        {draft ? (
          <>
            <input
              className="input font-semibold"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
            <label className="field-label">{t("description")}</label>
            <textarea
              className="input min-h-40 font-mono text-xs"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
            <div className="flex gap-2 flex-wrap">
              <select
                className="input !w-auto"
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as IssueStatus })}
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <select
                className="input !w-auto"
                value={draft.priority}
                onChange={(e) => setDraft({ ...draft, priority: e.target.value as IssuePriority })}
              >
                {(["low", "medium", "high"] as IssuePriority[]).map((p) => (
                  <option key={p} value={p}>
                    {priorityLabels[p]}
                  </option>
                ))}
              </select>
              <input
                className="input !w-auto"
                type="date"
                value={draft.due_date}
                onChange={(e) => setDraft({ ...draft, due_date: e.target.value })}
                title={t("dueDate")}
              />
            </div>
            <div className="flex gap-2">
              <button
                className="btn btn-primary"
                disabled={save.isPending}
                onClick={() => save.mutate()}
              >
                {t("save")}
              </button>
              <button className="btn btn-danger" onClick={remove}>
                <Trash2 size={14} />
                {t("delete")}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center text-sm text-[#5b6474] py-10">
            {t("issues")}
          </div>
        )}
      </div>
    </div>
  );
}