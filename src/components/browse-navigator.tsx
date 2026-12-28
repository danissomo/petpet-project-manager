"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Folder, House } from "lucide-react";
import { useLang } from "@/components/providers";

interface BrowseEntry {
  name: string;
  path: string;
}

interface BrowseResult {
  path: string;
  parent: string | null;
  home: string;
  dirs: BrowseEntry[];
}

export function BrowseNavigator({ onPick }: { onPick: (path: string) => void }) {
  const { t } = useLang();
  const [dir, setDir] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["browse", dir],
    queryFn: () =>
      fetch(`/api/browse${dir ? `?path=${encodeURIComponent(dir)}` : ""}`).then((r) => {
        if (!r.ok) return r.json().then((j) => Promise.reject(new Error(j.error)));
        return r.json() as Promise<BrowseResult>;
      }),
  });

  return (
    <div className="surface p-2 space-y-2">
      <div className="flex items-center gap-1.5">
        {data?.parent && (
          <button className="btn btn-ghost btn-icon" title=".." onClick={() => setDir(data.parent)}>
            <ChevronLeft size={14} />
          </button>
        )}
        <button className="btn btn-ghost btn-icon" title="~" onClick={() => setDir(null)}>
          <House size={14} />
        </button>
        <span className="text-xs font-mono text-[#9aa3b5] truncate flex-1" title={data?.path}>
          {data?.path ?? dir ?? "…"}
        </span>
      </div>
      <div className="max-h-48 overflow-y-auto space-y-0.5">
        {isLoading && <div className="text-xs text-[#5b6474] p-2">…</div>}
        {data?.dirs.map((d) => (
          <button
            key={d.path}
            className="flex items-center gap-2 w-full text-left text-sm px-2 py-1.5 rounded-md text-[#c3c9d6] hover:bg-[#1e2433]"
            onClick={() => setDir(d.path)}
          >
            <Folder size={14} className="text-indigo-400 shrink-0" />
            <span className="truncate">{d.name}</span>
            <ChevronRight size={12} className="ml-auto text-[#5b6474]" />
          </button>
        ))}
        {data && data.dirs.length === 0 && !isLoading && (
          <div className="text-xs text-[#5b6474] p-2">{t("all")}</div>
        )}
      </div>
      <button className="btn btn-primary w-full justify-center" onClick={() => data && onPick(data.path)}>
        {t("chooseDir")}: {data?.path}
      </button>
    </div>
  );
}