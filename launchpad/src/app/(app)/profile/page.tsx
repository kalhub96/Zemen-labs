import { ProfileView } from "@/components/profile/profile-view";

export const metadata = { title: "Profile | Zemen Labs" };

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your developer journey</h1>
        <p className="mt-1 text-muted-foreground">Every skill learned. Every milestone earned.</p>
      </header>
      <ProfileView />
    </div>
  );
}
