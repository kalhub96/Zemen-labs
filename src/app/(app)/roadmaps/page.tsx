import { RoadmapView } from "@/components/roadmap/roadmap-view";

export const metadata = { title: "Roadmaps | Zemen Labs" };

export default function RoadmapsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Full Stack roadmap</h1>
        <p className="mt-1 text-muted-foreground">See where you are and what to learn next.</p>
      </header>
      <RoadmapView />
    </div>
  );
}
