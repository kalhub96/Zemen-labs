import { AppShell } from "@/components/app-shell/app-shell";
import { UserProvider } from "@/components/auth/user-provider";
import { StatsProvider } from "@/components/progress/stats-provider";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <UserProvider>
      <StatsProvider>
        <AppShell>{children}</AppShell>
      </StatsProvider>
    </UserProvider>
  );
}
