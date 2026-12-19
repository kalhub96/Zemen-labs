import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";
import { ClubView } from "@/components/club/club-view";

export const metadata = { title: "Club | Zemen Labs" };

export default function ClubPage() {
  if (!FEATURES.club) notFound();
  return <ClubView />;
}
