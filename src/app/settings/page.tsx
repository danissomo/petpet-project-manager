import { LaunchersSettings } from "@/components/launchers-settings";

export default function SettingsPage() {
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-white">Настройки</h1>
      <LaunchersSettings />
    </div>
  );
}