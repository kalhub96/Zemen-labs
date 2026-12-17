import { SettingsView } from "../../../components/settings/settings-view";

export const metadata = { title: "Settings | Zemen Labs" };

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-muted-foreground">Manage your profile, goal and preferences.</p>
      </header>
      <SettingsView />
    </div>
  );
}