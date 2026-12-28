"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { COLUMNS, type Card, type IssueStatus } from "@/lib/types";
import { COLUMNS_EN } from "@/lib/i18n";
import { useLang } from "@/components/providers";
import { CardDialog } from "@/components/card-dialog";

function SortableCard({
  card,
  showProject,
  onEdit,
  onDelete,
}: {
  card: Card;
  showProject: boolean;
  onEdit: (card: Card) => void;
  onDelete: (card: Card) => void;
}) {
  const { t } = useLang();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="surface p-2.5 cursor-grab active:cursor-grabbing group"
    >
      <div className="flex items-start justify-between gap-1.5">
        <span className="text-sm text-[#e6e8ee] break-words">{card.title}</span>
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 shrink-0">
          <button
            className="btn btn-ghost btn-icon"
            title={t("editCard")}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onEdit(card)}
          >
            <Pencil size={12} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-danger"
            title={t("delete")}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onDelete(card)}
          >
            <X size={12} />
          </button>
        </div>
      </div>
      {card.description && (
        <p className="text-xs text-[#7d8698] mt-1 line-clamp-2 whitespace-pre-line break-words">
          {card.description}
        </p>
      )}
      {showProject && card.project_name && (
        <div className="flex items-center gap-1.5 mt-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: card.group_color ?? "#5b6474" }}
          />
          <span className="text-[11px] text-[#5b6474] truncate">{card.project_name}</span>
          {card.issue_id && <span className="text-[11px] text-indigo-400/70">#{card.issue_id}</span>}
        </div>
      )}
    </div>
  );
}
function Column({
  column,
  cards,
  showProject,
  onAdd,
  onEdit,
  onDelete,
}: {
  column: { id: IssueStatus; title: string };
  cards: Card[];
  showProject: boolean;
  onAdd: (column: IssueStatus) => void;
  onEdit: (card: Card, column: IssueStatus) => void;
  onDelete: (card: Card) => void;
}) {
  const { t } = useLang();
  const { setNodeRef, isOver } = useDroppable({ id: `col-${column.id}` });
  return (
    <div
      ref={setNodeRef}
      className={`surface flex flex-col min-h-40 p-2.5 ${isOver ? "!border-indigo-500/60" : ""}`}
    >
      <div className="flex items-center justify-between px-1 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#9aa3b5] uppercase tracking-wide">
            {column.title}
          </span>
          <span className="text-xs text-[#5b6474]">{cards.length}</span>
        </div>
        <button className="btn btn-ghost btn-icon" title={t("addCard")} onClick={() => onAdd(column.id)}>
          <Plus size={14} />
        </button>
      </div>
      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {cards.map((card) => (
            <SortableCard
              key={card.id}
              card={card}
              showProject={showProject}
              onEdit={(c) => onEdit(c, column.id)}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

/**
 * Канбан-доска. projectId — доска одного проекта; без projectId — глобальная доска
 * по всем проектам (карточки отображают проект-владелец).
 */
export function KanbanBoard({
  projectId,
  showProject = false,
}: {
  projectId?: number;
  showProject?: boolean;
}) {
  const { t, lang } = useLang();
  const queryClient = useQueryClient();
  const queryKey = projectId ? ["cards", projectId] : ["cards", "global"];
  const [dialog, setDialog] = useState<{ column: IssueStatus; card?: Card | null } | null>(null);

  const { data: cards } = useQuery({
    queryKey,
    queryFn: () =>
      fetch(projectId ? `/api/cards?projectId=${projectId}` : "/api/cards").then(
        (r) => r.json() as Promise<Card[]>
      ),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const moveCard = useMutation({
    mutationFn: (payload: { id: number; board_column: IssueStatus; sort_order: number }) =>
      fetch(`/api/cards/${payload.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board_column: payload.board_column, sort_order: payload.sort_order }),
      }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cards"] });
      if (projectId) queryClient.invalidateQueries({ queryKey: ["issues", projectId] });
    },
  });

  const deleteCard = async (card: Card) => {
    if (!window.confirm(t("confirmDelete"))) return;
    await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["cards"] });
  };

  const all = cards ?? [];
  const columns = lang === "en" ? COLUMNS_EN : COLUMNS;

  const onDragEnd = (e: DragEndEvent) => {
    const activeId = Number(e.active.id);
    const active = all.find((c) => c.id === activeId);
    if (!active || !e.over) return;

    let targetColumn: IssueStatus | null = null;
    let overCardId: number | null = null;
    const overId = String(e.over.id);
    if (overId.startsWith("col-")) {
      targetColumn = overId.slice(4) as IssueStatus;
    } else {
      const overCard = all.find((c) => c.id === Number(overId));
      if (overCard) {
        targetColumn = overCard.board_column;
        overCardId = overCard.id;
      }
    }
    if (!targetColumn) return;

    const targetList = all
      .filter((c) => c.board_column === targetColumn && c.id !== activeId)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

    let index = targetList.length;
    if (overCardId !== null) {
      const idx = targetList.findIndex((c) => c.id === overCardId);
      if (idx >= 0) index = idx;
    }

    const before = targetList[index - 1];
    const after = targetList[index];
    let sortOrder: number;
    if (before && after) sortOrder = (before.sort_order + after.sort_order) / 2;
    else if (before) sortOrder = before.sort_order + 1;
    else if (after) sortOrder = after.sort_order - 1;
    else sortOrder = 1;

    if (active.board_column === targetColumn && Math.abs(active.sort_order - sortOrder) < 1e-9) return;
    moveCard.mutate({ id: activeId, board_column: targetColumn, sort_order: sortOrder });
  };

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 items-start">
          {columns.map((col) => (
            <Column
              key={col.id}
              column={col}
              cards={all
                .filter((c) => c.board_column === col.id)
                .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)}
              showProject={showProject}
              onAdd={(column) => setDialog({ column, card: null })}
              onEdit={(card, column) => setDialog({ column, card })}
              onDelete={deleteCard}
            />
          ))}
        </div>
      </DndContext>
      {dialog && (
        <CardDialog
          projectId={projectId}
          column={dialog.column}
          card={dialog.card}
          onClose={() => setDialog(null)}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ["cards"] })}
        />
      )}
    </>
  );
}
