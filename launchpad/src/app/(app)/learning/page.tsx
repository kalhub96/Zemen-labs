import { MyLearning } from "@/components/learning/my-learning";

export const metadata = { title: "My learning | Zemen Labs" };

export default function LearningPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My learning</h1>
        <p className="mt-1 text-muted-foreground">Pick up where you left off.</p>
      </header>
      <MyLearning />
    </div>
  );
}
