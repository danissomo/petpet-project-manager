"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import type { Launcher } from "@/lib/types";

export function LaunchersSettings() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["launchers"],
    queryFn: () => fetch("/api/launchers").then((r) => r.json()) as Promise<{ launchers: Launcher[] }>,
  });
  const [list, setList] = useState<Launcher[]>([]);

  useEffect(() => {
    if (data) setList(data.launchers);
  }, [data]);

  const save = async () => {
    await fetch("/api/launchers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ launchers: list }),
    });
    queryClient.invalidateQueries({ queryKey: ["launchers"] });
  };

  return (
    <div className="space-y-3 max-w-2xl">
      <p className="text-sm text-[#5b6474]">
        Программы-«реакторы» для открытия проектов. Команда запускается из терминала
        (например, <code className="font-mono">code</code>, <code className="font-mono">cursor</code>,{" "}
        <code className="font-mono">zed</code>). Кнопка «Открыть в браузере» появляется
        автоматически, если у проекта есть git-remote.
      </p>
      {list.map((l, i) => (
        <div key={i} className="surface p-3 flex items-center gap-2">
          <input
            className="input"
            placeholder="Название (на кнопке)"
            value={l.name}
            onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
          />
          <input
            className="input font-mono"
            placeholder="Команда"
            value={l.command}
            onChange={(e) =>
              setList(list.map((x, j) => (j === i ? { ...x, command: e.target.value } : x)))
            }
          />
          <button
            className="btn btn-ghost btn-icon btn-danger shrink-0"
            title="Удалить"
            onClick={() => setList(list.filter((_, j) => j !== i))}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <button
          className="btn"
          onClick={() =>
            setList([
              ...list,
              { id: `custom-${Date.now()}`, name: "Новый", command: "" },
            ])
          }
        >
          <Plus size={14} />
          Добавить
        </button>
        <button className="btn btn-primary" onClick={save}>
          Сохранить
        </button>
      </div>
    </div>
  );
}