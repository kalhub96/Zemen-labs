"use client";

import {useState} from "react";
import { Clock, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import {COURSES, type Course} from "@/lib/courses";
import {Button} from "@/components/ui/button";
import {Chip} from "@/components/ui/chip";
import { Progress } from "@/components/ui/progress";

const TABS = ["Active", "Completed"] as const;
type Tab = (typeof TABS)[number];

function Row({ c }: { c: Course}) {
    const done = c.status === "Completed";
    return (
        <li className="flex flex-col gap-4 rounded-[12px] border bg-card p-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="purple">{c.title}</Chip>
                    <Chip>{c.difficulty}</Chip>
                </div>
                <h3 className="mt-2 font-semibold">{c.title}</h3>
                <p className="mt-1 flex flex-warp item-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex item-center gap-1"><Clock className="w-3.5 h-3.5" /> {c.hours} hours</span>
                    <span className="inline-flex item-center gap-1"><ListChecks className="w-3.5 h-3.5" /> {c.lessons} lessons</span>
                </p>
            <div className="mt-3 flex item-center gap-3">
                <Progress value={c.progress} label={`${c.title} progress`} className="flex-1" />
                <span className="text-xs tabular-nums text-muted-foreground">{c.progress}%</span>
            </div>
            </div>
            <Button  href="/lesson" variant={done ? "secondary" : "primary"}>
                {done ? "Review course" : "Continue course"}
            </Button>
        </li>
    );
}

export function MyLearning() {
    const [tab, setTab] = useState<Tab>("Active");
    const courses = COURSES.filter((c) => c.status === "In progress");
    const completed = COURSES.filter((c) => c.status === "Completed");
    const next = COURSES.filter((c) => c.status === "Not started").slice(0, 3);
    const list = tab === "Active" ? courses : completed;

    return (
        <div className="space-y-8">
            <section aria-label="My courses">
                <div role="tablist" aria-label="Course status" className="flex gap-1 border-b">
                    {TABS.map((t) => (
                        <button
                            key={t}
                            role="tab"
                            id={`tab-${t}`}
                            aria-selected={tab === t}
                            aria-controls="learning-panel"
                            onClick={() => setTab(t)}
                            className={cn(
                            "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                            tab === t
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground",)}
                        >
                            {t}
                            <span className="ml-2 rounded-full bg-chip-neutral px-2 py-0.5 text-xs text-chip-neutral-fg">
                                {t === "Active" ? courses.length : completed.length}
                            </span>
                        </button>
                    ))}
                </div>
                
                <div id="learning-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-4">
                    {list.length === 0 ? (
                        <div className="rounded-[12px] border bg-card p-10 text-center">
                            <p className="font-medium">{tab === "Active" ? "No courses in progress." : "No completed courses."}</p>
                            <p className="mt-1 text-sm text-muted-foreground">Pick a course to get started.</p>
                            <Button href="/courses" variant="primary" className="mt-4">
                                Explore courses
                            </Button>
                        </div>   
                    ):(
                        <ul className="space-y-3">
                            {list.map((c) => (
                                <Row key={c.id} c={c} />
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            <section aria-label="next-h">
                <div className="flex items-baseline justify-between gap-3">
                    <h2 id="next-h" className="text-base font-semibold">Start something new</h2>
                    <Button href="/courses" variant="ghost">
                        View all courses
                    </Button>
                </div>
                <ul>
                    {next.map((c) => (
                        <li key={c.id} className="flex flex-col rounded-[12px] border bg-card p-5 sm:flex-row">
                            <Chip tone="blue" className="self-start">{c.track}</Chip>
                            <h3 className="mt-3 font-semibold">{c.title}</h3>
                            <p className=" mt-3.5 text-sm text-muted-foreground">{c.summary}</p>
                            <p className="mt-4 text-xs text-muted-foreground">{c.hours} hours . {c.lessons} lessons</p>
                            <Button href="/lesson" className="mt-3 w-half sm:mt-0 sm:ml-auto" >
                                Start course
                            </Button>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    )
}