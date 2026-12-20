import { LessonReader } from "@/components/progress/lesson-reader";

export const metadata = { title: "Lesson | Zemen Labs" };

export default async function LessonPage({ params }: PageProps<"/learning/[courseId]/lessons/[lessonId]">) {
  const { courseId, lessonId } = await params;
  return <LessonReader courseId={courseId} lessonId={lessonId} />;
}
