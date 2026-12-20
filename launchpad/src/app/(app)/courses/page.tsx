import { Suspense } from "react";
import { Catalog } from "@/components/courses/catalog";

export const metadata = { title: "Explore courses | Zemen Labs" };

export default function CoursesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Explore courses</h1>
        <p className="mt-1 text-muted-foreground">Short, hands on courses that map to your roadmap.</p>
      </header>
      <Suspense>
        <Catalog />
      </Suspense>
    </div>
  );
}
