"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, ScanSearch } from "lucide-react";
import { ProjectCard } from "@/components/project-card";
import { AddProjectDialog } from "@/components/add-project-dialog";
import { ScanDialog } from "@/components/scan-dialog";
import { useLang } from "@/components/providers";
import type { Group, Launcher, Project } from "@/lib/types";

function Dashboard() {
  const searchParams = useSearchParams();
  const groupFilter = searchParams.get("group");
  const [adding, setAdding] = useState(false);
  const [scanning, setScanning] = useState(false);
  const { t } = useLang();

  const { data: groups } = useQuery({
    queryKey: ["groups"],
    queryFn: () => fetch("/api/groups").then((r) => r.json()) as Promise<Group[]>,
  });
  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => fetch("/api/projects").then((r) => r.json()) as Promise<Project[]>,
  });
  const { data: launchersData } = useQuery({
    queryKey: ["launchers"],
    queryFn: () => fetch("/api/launchers").then((r) => r.json()) as Promise<{ launchers: Launcher[] }>,
  });

  const allGroups = groups ?? [];
  const allProjects = projects ?? [];
  const launchers = launchersData?.launchers ?? [];

  const filterGroup = groupFilter ? allGroups.find((g) => g.id === Number(groupFilter)) : null;
  const visible = filterGroup
    ? allProjects.filter((p) => p.group_id === filterGroup.id)
    : allProjects;

  const sections = filterGroup
    ? [{ group: filterGroup, projects: visible }]
    : [
        ...allGroups
          .filter((g) => allProjects.some((p) => p.group_id === g.id))
          .map((g) => ({ group: g, projects: allProjects.filter((p) => p.group_id === g.id) })),
        ...(allProjects.some((p) => p.group_id === null)
          ? [{ group: null, projects: allProjects.filter((p) => p.group_id === null) }]
          : []),
      ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold text-white">
            {filterGroup ? `${t("group")}: ${filterGroup.name}` : t("allProjects")}
          </h1>
          <p className="text-sm text-[#5b6474] mt-1">
            {visible.length} {t("projects")}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn" onClick={() => setScanning(true)}>
            <ScanSearch size={15} />
            {t("scanDir")}
          </button>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={15} />
            {t("addProject")}
          </button>
        </div>
      </div>

      {visible.length === 0 && (
        <div className="surface p-8 text-center text-sm text-[#5b6474]">
          {allProjects.length === 0 ? t("noProjects") : t("nothingFound")}
        </div>
      )}

      {sections.map(({ group, projects: list }) => (
        <div key={group?.id ?? "none"} className="space-y-2">
          <div className="flex items-center gap-2">
            {group && (
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: group.color }} />
            )}
            <h2 className="text-sm font-semibold text-[#9aa3b5]">{group?.name ?? t("ungrouped")}</h2>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {list.map((p) => (
              <ProjectCard key={p.id} project={p} launchers={launchers} groups={allGroups} />
            ))}
          </div>
        </div>
      ))}

      {adding && <AddProjectDialog groups={allGroups} onClose={() => setAdding(false)} />}
      {scanning && <ScanDialog groups={allGroups} onClose={() => setScanning(false)} />}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}