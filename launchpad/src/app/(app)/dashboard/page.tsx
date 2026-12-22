import { FEATURES } from "@/lib/features";
import { CalendarDays, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SideCards } from "@/components/dashboard/side-cards";
import { ContinueCard } from "@/components/dashboard/continue-card";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { WeeklyActivity } from "@/components/dashboard/weekly-activity";
import { UserFirstName } from "@/components/auth/user-text";

export const metadata = { title: "Dashboard | Zemen Labs" };

const card = "rounded-[12px] border bg-card p-5";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, <UserFirstName /></h1>
        <p className="mt-1 text-muted-foreground">
          Continue building your skills and making progress toward your goals.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <ContinueCard />

          <StatTiles />
          <WeeklyActivity />
        </div>

        <div className="space-y-6">
          <SideCards />

          {FEATURES.club ? (
            <section className={card} aria-labelledby="event-h">
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                <h2 id="event-h" className="text-sm font-medium">
                  Next club event
                </h2>
              </div>
              <p className="mt-2 text-base font-semibold">Git and GitHub for teams</p>
              <p className="mt-1 text-sm text-muted-foreground">Saturday workshop · 9:00 AM</p>
              <Button href="/club" variant="secondary" className="mt-4 w-full">
                <Sparkles className="h-4 w-4" />
                RSVP in the club page
              </Button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
