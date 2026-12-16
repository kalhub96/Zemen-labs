import { ExerciseView } from "@/components/exercise/exercise-view";
import { Variants } from "@/components/exercise/variants";

export const metadata = { title: "Coding exercise | Zemen Labs" };

export default function ExercisePage() {
  return (
    <div className="space-y-8">
      <ExerciseView />
      <Variants />
    </div>
  );
}
