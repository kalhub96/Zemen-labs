import { RoadmapEditor } from "@/components/admin/roadmap-editor";

export const metadata = { title: "Edit roadmap | Zemen Labs" };

export default async function AdminRoadmapPage({ params }: PageProps<"/admin/roadmaps/[roadmapId]">) {
  const { roadmapId } = await params;
  return <RoadmapEditor roadmapId={roadmapId} />;
}
