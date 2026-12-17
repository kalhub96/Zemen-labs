import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { NAV } from "@/components/app-shell/nav";

const extra: { label: string; href: string }[] = [];
const built = ["/dashboard", "/courses", "/roadmaps", "/profile", "/projects", "/club", "/learning", "/certificates"];
const pages = [...NAV, ...extra].filter((p) => !built.includes(p.href));

export function generateStaticParams() {
  return pages.map((p) => ({ section: p.href.slice(1) }));
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const page = pages.find((p) => p.href === `/${section}`);
  if (!page) notFound();

  return (
    <div className="rounded-[12px] border bg-card p-8">
      <h1 className="text-2xl font-semibold tracking-tight">{page.label}</h1>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        This screen is next in the build order. The dashboard and app shell are done.
      </p>
      <Button href="/dashboard" className="mt-6">
        Back to dashboard
      </Button>
    </div>
  );
}
