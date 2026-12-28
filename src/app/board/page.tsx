"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { KanbanBoard } from "@/components/kanban";
import type { Project } from "@/lib/types";

export default function BoardPage() {
  const [projectFilter, setProjectFilter] = useState<string>("");
  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => fetch("/api/projects").then((r) => r.json() as Promise<Project[]>),
  });

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold text-white">Общая канбан-доска</h1>
          <p className="text-sm text-[#5b6474] mt-1">
            Карточки всех проектов. Перетаскивайте между колонками — статус ишью синхронизируется.
          </p>
        </div>
        <select
          className="input !w-auto"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
        >
          <option value="">Все проекты</option>
          {(projects ?? []).map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <FilteredGlobalBoard projectFilter={projectFilter} />
    </div>
  );
}

function FilteredGlobalBoard({ projectFilter }: { projectFilter: string }) {
  // Глобальная доска с опциональным фильтром по проекту: рендерим ту же KanbanBoard,
  // но скрываем чужие карточки через CSS-обёртку не выйдет — поэтому при фильтре
  // используем проекдную доску.
  if (projectFilter) return <KanbanBoard projectId={Number(projectFilter)} />;
  return <KanbanBoard showProject />;
}