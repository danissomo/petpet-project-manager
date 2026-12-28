"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { useLang } from "@/components/providers";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Панель README проекта (если файл есть в корне). */
export function ReadmePanel({ projectId }: { projectId: number }) {
  const { t } = useLang();
  const { data, isLoading } = useQuery({
    queryKey: ["readme", projectId],
    queryFn: () =>
      fetch(`/api/projects/${projectId}/readme`).then(
        (r) => r.json() as Promise<{ name: string | null; content: string | null }>
      ),
  });

  if (isLoading) return <div className="text-sm text-[#5b6474]">…</div>;
  if (!data?.content) {
    return (
      <div className="surface p-6 text-sm text-[#5b6474] flex items-center gap-2">
        <BookOpen size={16} />
        {t("emptyReadme")}
      </div>
    );
  }
  return (
    <div className="surface p-5">
      <div className="text-xs text-[#5b6474] font-mono mb-3">{data.name}</div>
      <div className="markdown-preview text-sm text-[#c3c9d6]">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.content}</ReactMarkdown>
      </div>
    </div>
  );
}