import { AppShell } from "@/components/app-shell/app-shell";
import { UserProvider } from "@/components/auth/user-provider";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <UserProvider>
      <AppShell>{children}</AppShell>
    </UserProvider>
  );
}
