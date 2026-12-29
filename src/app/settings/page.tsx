import { LaunchersSettings } from "@/components/launchers-settings";
import { ObsidianSettings } from "@/components/obsidian-settings";

export default function SettingsPage() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold text-white">Настройки</h1>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9aa3b5]">Obsidian</h2>
        <ObsidianSettings />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9aa3b5]">Запускаторы</h2>
        <LaunchersSettings />
      </section>
    </div>
  );
}