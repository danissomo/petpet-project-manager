"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "./modal";
import { BrowseNavigator } from "./browse-navigator";
import { useLang } from "@/components/providers";
import type { Group } from "@/lib/types";

export function AddProjectDialog({
  groups,
  onClose,
}: {
  groups: Group[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { t } = useLang();
  const [path, setPath] = useState("");
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState<string>("");
  const [browsing, setBrowsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () =>
      fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          name: name || undefined,
          group_id: groupId === "" ? null : Number(groupId),
        }),
      }).then((r) => {
        if (!r.ok) return r.json().then((j) => Promise.reject(new Error(j.error ?? t("errorOccurred"))));
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <Modal title={t("addProject")} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="field-label">{t("path")}</label>
          <div className="flex gap-1.5">
            <input
              className="input font-mono text-xs"
              placeholder="/home/user/projects/my-app или ~/projects/my-app"
              value={path}
              onChange={(e) => {
                setPath(e.target.value);
                setError(null);
              }}
            />
            <button className="btn shrink-0" onClick={() => setBrowsing((b) => !b)}>
              {t("browse")}
            </button>
          </div>
        </div>
        {browsing && <BrowseNavigator onPick={(p) => (setPath(p), setBrowsing(false))} />}
        <div>
          <label className="field-label">{t("name")} ({t("all")} = {t("files")})</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="field-label">{t("group")}</label>
          <select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">{t("ungrouped")}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        {error && <div className="text-xs text-red-400">{error}</div>}
        <button
          className="btn btn-primary w-full justify-center"
          disabled={!path || add.isPending}
          onClick={() => add.mutate()}
        >
          {t("addProject")}
        </button>
      </div>
    </Modal>
  );
}
