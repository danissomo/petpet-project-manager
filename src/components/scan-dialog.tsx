"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FolderGit2, Plus } from "lucide-react";
import { Modal } from "./modal";
import { BrowseNavigator } from "./browse-navigator";
import { useLang } from "@/components/providers";
import type { Group } from "@/lib/types";

interface ScanResult {
  path: string;
  name: string;
  hasGit: boolean;
  hasReadme: boolean;
}

/** Диалог сканирования: поиск директорий с .git или README и массовое добавление проектов. */
export function ScanDialog({
  groups,
  onClose,
}: {
  groups: Group[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { t } = useLang();
  const [path, setPath] = useState("~/");
  const [depth, setDepth] = useState(2);
  const [results, setResults] = useState<ScanResult[] | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [groupId, setGroupId] = useState<string>("");
  const [browsing, setBrowsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = useMutation({
    mutationFn: () =>
      fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, depth }),
      }).then((r) => {
        if (!r.ok) return r.json().then((j) => Promise.reject(new Error(j.error ?? t("errorOccurred"))));
        return r.json() as Promise<{ results: ScanResult[] }>;
      }),
    onSuccess: (data) => {
      setResults(data.results);
      setExcluded(new Set());
      setError(null);
    },
    onError: (e: Error) => setError(e.message),
  });

  const addAll = async () => {
    const toAdd = (results ?? []).filter((r) => !excluded.has(r.path));
    for (const r of toAdd) {
      await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: r.path,
          group_id: groupId === "" ? null : Number(groupId),
        }),
      });
    }
    queryClient.invalidateQueries({ queryKey: ["projects"] });
    onClose();
  };

  return (
    <Modal title={t("scanDir")} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="field-label">{t("path")}</label>
          <div className="flex gap-1.5">
            <input
              className="input font-mono text-xs"
              placeholder="~ или ~/projects"
              value={path}
              onChange={(e) => {
                setPath(e.target.value);
                setError(null);
              }}
            />
            <button className="btn shrink-0" onClick={() => setBrowsing((b) => !b)}>
              {t("browse")}
            </button>
            <button className="btn btn-primary shrink-0" disabled={scan.isPending} onClick={() => scan.mutate()}>
              {t("scan")}
            </button>
          </div>
        </div>
        {browsing && <BrowseNavigator onPick={(p) => (setPath(p), setBrowsing(false))} />}
        <div className="flex items-center gap-2">
          <label className="field-label !mb-0">{t("scanDepth")}</label>
          <select className="input !w-auto text-xs" value={depth} onChange={(e) => setDepth(Number(e.target.value))}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
            <option value={4}>4</option>
          </select>
        </div>

        {results && (
          <>
            <div className="text-xs text-[#9aa3b5]">
              {t("scanFound")}: <b>{results.length}</b>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-0.5 surface p-2">
              {results.length === 0 && <div className="text-xs text-[#5b6474] p-2">{t("nothingFound")}</div>}
              {results.map((r) => (
                <label
                  key={r.path}
                  className="flex items-center gap-2 text-sm px-2 py-1.5 rounded-md text-[#c3c9d6] hover:bg-[#1e2433] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={!excluded.has(r.path)}
                    onChange={(e) => {
                      const next = new Set(excluded);
                      if (e.target.checked) next.delete(r.path);
                      else next.add(r.path);
                      setExcluded(next);
                    }}
                  />
                  <span className="truncate flex-1">{r.name}</span>
                  {r.hasGit && (
                    <span className="badge bg-emerald-600/15 text-emerald-400">
                      <FolderGit2 size={10} /> git
                    </span>
                  )}
                  {r.hasReadme && <span className="badge bg-sky-600/15 text-sky-400">README</span>}
                </label>
              ))}
            </div>
          </>
        )}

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
          disabled={!results || results.length === 0 || results.length === excluded.size}
          onClick={addAll}
        >
          <Plus size={14} />
          {t("scanAddAll")}
        </button>
      </div>
    </Modal>
  );
}