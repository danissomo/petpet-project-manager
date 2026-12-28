"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FileText, Folder } from "lucide-react";
import { useLang } from "@/components/providers";

interface FsEntry {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Встроенный файловый менеджер проекта: навигация + предпросмотр текстовых файлов. */
export function FilesPanel({ projectId }: { projectId: number }) {
  const { t } = useLang();
  const [dir, setDir] = useState(""); // относительный путь внутри проекта
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const { data: listing } = useQuery({
    queryKey: ["fs", projectId, dir],
    queryFn: () =>
      fetch(`/api/projects/${projectId}/fs?path=${encodeURIComponent(dir)}`).then(
        (r) => r.json() as Promise<{ entries: FsEntry[]; rel: string }>
      ),
  });

  const { data: fileData } = useQuery({
    queryKey: ["fs-file", projectId, selectedFile],
    enabled: !!selectedFile,
    queryFn: () =>
      fetch(`/api/projects/${projectId}/fs?path=${encodeURIComponent(selectedFile!)}`).then(
        (r) =>
          r.json() as Promise<{
            file: { name: string; path: string; size: number; content: string | null };
          }>
      ),
  });

  const openEntry = (e: FsEntry) => {
    if (e.isDir) {
      setDir(e.path);
      setSelectedFile(null);
    } else {
      setSelectedFile(e.path);
    }
  };

  const goUp = () => {
    const parts = dir.split("/").filter(Boolean);
    parts.pop();
    setDir(parts.join("/"));
    setSelectedFile(null);
  };

  return (
    <div className="grid lg:grid-cols-[minmax(280px,1fr)_2fr] gap-3 items-start">
      <div className="surface p-2.5">
        <div className="flex items-center gap-1.5 mb-2">
          <button
            className="btn btn-ghost btn-icon"
            title=".."
            onClick={goUp}
            disabled={dir === ""}
          >
            <ChevronRight size={14} className="rotate-180" />
          </button>
          <span className="text-xs font-mono text-[#9aa3b5] truncate flex-1">
            /{dir || ""}
          </span>
        </div>
        <div className="max-h-[60vh] overflow-y-auto space-y-0.5">
          {(listing?.entries ?? []).map((e) => (
            <button
              key={e.path}
              className={`flex items-center gap-2 w-full text-left text-sm px-2 py-1.5 rounded-md ${
                selectedFile === e.path
                  ? "bg-indigo-600/25 text-white"
                  : "text-[#c3c9d6] hover:bg-[#1e2433]"
              }`}
              onClick={() => openEntry(e)}
            >
              {e.isDir ? (
                <Folder size={14} className="text-indigo-400 shrink-0" />
              ) : (
                <FileText size={14} className="text-[#5b6474] shrink-0" />
              )}
              <span className="truncate">{e.name}</span>
              <span className="ml-auto text-[10px] text-[#5b6474] shrink-0">
                {e.isDir ? "" : formatSize(e.size)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="surface p-4 min-h-40">
        {!selectedFile && <div className="text-sm text-[#5b6474]">{t("noFileSelected")}</div>}
        {selectedFile && fileData && (
          <>
            <div className="text-xs text-[#5b6474] font-mono mb-2 truncate" title={selectedFile}>
              {selectedFile} · {formatSize(fileData.file.size)}
            </div>
            {fileData.file.content !== null ? (
              <pre className="text-xs font-mono text-[#c3c9d6] whitespace-pre-wrap break-words max-h-[60vh] overflow-y-auto">
                {fileData.file.content}
              </pre>
            ) : (
              <div className="text-sm text-[#5b6474]">
                {fileData.file.size === 0 ? "" : t("binary")}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}