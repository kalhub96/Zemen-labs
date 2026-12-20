"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Code2, Map as MapIcon, Search } from "lucide-react";
import { useDebounced, useResource } from "@/lib/use-resource";

type Result = {
  courses: { id: string; title: string; track: string }[];
  roadmaps: { id: string; title: string; track: string }[];
  projects: { key: string; title: string }[];
};

function Results({ q, onPick }: { q: string; onPick: () => void }) {
  const { data, error } = useResource<Result>(`/search?q=${encodeURIComponent(q)}`);
  if (error) return <p role="alert" className="px-4 py-3 text-sm text-error">{error}</p>;
  if (!data) return <p role="status" className="px-4 py-3 text-sm text-muted-foreground">Searching</p>;
  const groups = [
    { label: "Courses", icon: BookOpen, rows: data.courses.map((c) => ({ key: c.id, href: `/courses?q=${encodeURIComponent(c.title)}`, title: c.title, meta: c.track })) },
    { label: "Roadmaps", icon: MapIcon, rows: data.roadmaps.map((r) => ({ key: r.id, href: "/roadmaps", title: r.title, meta: r.track })) },
    { label: "Projects", icon: Code2, rows: data.projects.map((p) => ({ key: p.key, href: "/projects", title: p.title, meta: "Project" })) },
  ].filter((g) => g.rows.length);
  if (groups.length === 0) return <p role="status" className="px-4 py-3 text-sm text-muted-foreground">Nothing found for “{q}”.</p>;
  return (
    <div>
      {groups.map((g) => (
        <section key={g.label} aria-label={g.label}>
          <h3 className="px-4 pb-1 pt-3 text-xs font-medium text-muted-foreground">{g.label}</h3>
          <ul>
            {g.rows.map((r) => (
              <li key={r.key}>
                <Link href={r.href} onClick={onPick} className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-raised">
                  <g.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="text-xs text-muted-foreground">{r.meta}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function GlobalSearch() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const q = useDebounced(text.trim(), 250);
  const box = useRef<HTMLDivElement>(null);
  const panel = useId();
  const show = open && text.trim().length >= 2 && q.length >= 2;

  useEffect(() => {
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  return (
    <div ref={box} className="relative min-w-0 max-w-xl flex-1" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <label className="relative block">
        <span className="sr-only">Search</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          aria-controls={show ? panel : undefined}
          placeholder="Search courses, roadmaps and projects"
          className="h-10 w-full rounded-[8px] border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground"
        />
      </label>
      {show ? (
        <div id={panel} className="absolute left-0 right-0 top-12 z-30 max-h-[70vh] overflow-auto rounded-[12px] border bg-card pb-2 shadow-lg">
          <Results key={q} q={q} onPick={() => { setOpen(false); setText(""); }} />
        </div>
      ) : null}
    </div>
  );
}
