"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { useLang } from "@/components/providers";

/** Диалог карточки канбан: название + описание. Без projectId — глобальная доска. */
export function CardDialog({
  projectId,
  column,
  card,
  onClose,
  onSaved,
}: {
  projectId?: number;
  column: string;
  card?: { id: number; title: string; description?: string; project_id: number } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLang();
  const [title, setTitle] = useState(card?.title ?? "");
  const [description, setDescription] = useState(card?.description ?? "");
  const [pickProject, setPickProject] = useState<number | "">(card?.project_id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    enabled: !projectId,
    queryFn: () => fetch("/api/projects").then((r) => r.json() as Promise<{ id: number; name: string }[]>),
  });

  const save = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    const body: Record<string, unknown> = { title: title.trim(), description, board_column: column };
    if (projectId) {
      body.project_id = projectId;
    } else {
      if (!pickProject) {
        setError(t("typeProjects") + "?");
        setSaving(false);
        return;
      }
      body.project_id = pickProject;
    }
    const res = await fetch(card ? `/api/cards/${card.id}` : "/api/cards", {
      method: card ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      setError(t("errorOccurred"));
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <Modal title={card ? t("editCard") : t("addCard")} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div>
          <label className="field-label">{t("title")}</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="field-label">{t("description")}</label>
          <textarea
            className="input min-h-24"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        {!projectId && (
          <div>
            <label className="field-label">{t("typeProjects")}</label>
            <select
              className="input"
              value={pickProject}
              onChange={(e) => setPickProject(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="">—</option>
              {(projects ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {error && <div className="text-xs text-red-400">{error}</div>}
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>
            {t("cancel")}
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving || !title.trim()}>
            {t("save")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
