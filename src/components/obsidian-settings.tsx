"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, RefreshCw, Upload } from "lucide-react";

/** Настройка интеграции с Obsidian: путь к vault, экспорт и импорт заметок. */
export function ObsidianSettings() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["obsidian"],
    queryFn: () =>
      fetch("/api/obsidian").then((r) => r.json()) as Promise<{ vault: string | null; configured: boolean }>,
  });
  const [vault, setVault] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setVault(data.vault ?? "");
  }, [data]);

  const run = async (fn: () => Promise<{ ok?: boolean; error?: string }>) => {
    setBusy(true);
    try {
      setStatus((await fn()).error ?? "Готово");
    } catch {
      setStatus("Ошибка");
    } finally {
      setBusy(false);
      queryClient.invalidateQueries({ queryKey: ["obsidian"] });
    }
  };

  const save = () =>
    run(() =>
      fetch("/api/obsidian", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vault }),
      }).then((r) => r.json())
    );

  const syncAll = async () => {
    setBusy(true);
    const j = ((await fetch("/api/obsidian/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })).json()) as { exported?: number; error?: string };
    setBusy(false);
    setStatus(j.error ?? `Экспортировано заметок: ${j.exported ?? 0}`);
    queryClient.invalidateQueries({ queryKey: ["obsidian"] });
  };

  const importAll = async () => {
    setBusy(true);
    const j = ((await fetch("/api/obsidian/import", { method: "POST" })).json()) as {
      created?: number;
      updated?: number;
      skipped?: number;
      error?: string;
    };
    setBusy(false);
    setStatus(j.error ?? `Создано: ${j.created ?? 0} · обновлено: ${j.updated ?? 0} · пропущено: ${j.skipped ?? 0}`);
    queryClient.invalidateQueries({ queryKey: ["notes"] });
  };

  return (
    <div className="space-y-3 max-w-2xl">
      <p className="text-sm text-[#5b6474]">
        Заметки экспортируются в Markdown в подкаталог <code className="font-mono">PPM</code> вашего vault
        (<code className="font-mono">&lt;vault&gt;/PPM/&lt;проект&gt;/&lt;заметка&gt;.md</code>) с frontmatter
        для обратной синхронизации. Кнопка «Открыть в Obsidian» в заметках открывает файл через URI-протокол
        <code className="font-mono"> obsidian://</code>. Путь можно указывать с <code className="font-mono">~</code>.
      </p>
      <div className="surface p-3 flex items-center gap-2">
        <input
          className="input font-mono"
          placeholder="Путь к vault, например ~/MyVault"
          value={vault}
          onChange={(e) => setVault(e.target.value)}
        />
        <button className="btn btn-primary shrink-0" disabled={busy} onClick={save}>
          Сохранить
        </button>
      </div>
      <div className="flex gap-2 flex-wrap">
        <button className="btn" disabled={busy} onClick={syncAll}>
          <RefreshCw size={14} />
          Синхронизировать в Obsidian
        </button>
        <button className="btn" disabled={busy} onClick={importAll}>
          <Upload size={14} />
          Импортировать из Obsidian
        </button>
      </div>
      {status && <div className="text-xs text-[#5b6474] flex items-center gap-1"><Download size={12} />{status}</div>}
    </div>
  );
}