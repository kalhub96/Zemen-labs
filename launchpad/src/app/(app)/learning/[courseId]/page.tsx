import { CourseProgress } from "@/components/progress/course-progress";

export const metadata = { title: "Course | Zemen Labs" };

export default async function CoursePage({ params }: PageProps<"/learning/[courseId]">) {
  const { courseId } = await params;
  return <CourseProgress courseId={courseId} />;
}
