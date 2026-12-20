import { LessonsAdmin } from "@/components/admin/lessons-admin";

export const metadata = { title: "Manage lessons | Zemen Labs" };

export default async function AdminLessonsPage({ params }: PageProps<"/admin/courses/[courseId]/lessons">) {
  const { courseId } = await params;
  return <LessonsAdmin courseId={courseId} />;
}
