"use client";

import { useState } from "react";
import { useUser } from "@/components/auth/user-provider";
import { api, ApiError } from "@/lib/api";
import { eventDay, eventTime, type EventItem, type Page } from "@/lib/content";
import { useResource } from "@/lib/use-resource";
import { CalendarDays, Check, Clock, MapPin, Megaphone, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { SkeletonRows } from "@/components/ui/skeleton";

const kindTone: Record<string, ChipTone> = { Workshop: "purple", Hackathon: "amber", "Study session": "blue" };

const LEADERS = [
  { name: "Hana Tesfaye", hours: 14.5, streak: 31 },
  { name: "Samuel Bekele", hours: 13, streak: 19 },
  { name: "Dawit Alemu", hours: 12, streak: 12 },
  { name: "Marta Girma", hours: 9.5, streak: 8 },
  { name: "Yonas Haile", hours: 8, streak: 5 },
  { name: "Selam Worku", hours: 6.5, streak: 4 },
];

const NEWS = [
  { title: "Welcome to Zemen Labs", text: "Pick a track, follow the roadmap and post your questions in the lesson discussions.", when: "2 days ago" },
  { title: "Hackathon registration is open", text: "Teams of three or four. RSVP below to reserve a place.", when: "4 days ago" },
  { title: "New course: SQL and Database Design", text: "Now available in the course catalog.", when: "1 week ago" },
];

export function ClubView() {
  const { user } = useUser();
  const { data, error, loading, reload } = useResource<Page<EventItem>>("/events?limit=50");
  const [changed, setChanged] = useState<Record<string, EventItem>>({});
  const [rsvpMsg, setRsvpMsg] = useState("");
  const events = (data?.items ?? []).map((e) => changed[e.id] ?? e);

  const toggle = async (e: EventItem) => {
    setRsvpMsg("");
    try {
      const next = await api<EventItem>(`/events/${e.id}/rsvp`, { method: e.mine ? "DELETE" : "POST" });
      setChanged((c) => ({ ...c, [e.id]: next }));
    } catch (err) {
      setRsvpMsg(err instanceof ApiError ? err.message : "Could not save your RSVP");
      reload();
    }
  };

  const card = "rounded-[12px] border bg-card p-5";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Club</h1>
        <p className="mt-1 text-muted-foreground">Events, announcements and this week&apos;s leaderboard.</p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className={card} aria-labelledby="events-h">
            <h2 id="events-h" className="flex items-center gap-2 text-base font-semibold">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              Upcoming events
            </h2>
            <p role="alert" className="mt-3 min-h-4 text-xs text-error">{rsvpMsg}</p>
            {error ? (
              <p role="alert" className="mt-4 text-sm text-error">{error}</p>
            ) : loading && !data ? (
              <SkeletonRows label="Loading events" count={3} className="mt-4" />
            ) : events.length === 0 ? (
              <p className="mt-4 rounded-[10px] border p-6 text-center text-sm text-muted-foreground">No upcoming events yet. Check back soon.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="flex flex-col gap-3 rounded-[10px] border p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <Chip tone={kindTone[e.kind]}>{e.kind}</Chip>
                      <h3 className="mt-2 font-medium">{e.title}</h3>
                      {e.description ? <p className="mt-1 text-sm text-muted-foreground">{e.description}</p> : null}
                      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{eventDay(e.startsAt)}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{eventTime(e.startsAt)}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{e.place}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {e.going}{e.capacity !== null ? ` of ${e.capacity}` : ""} going
                        </span>
                      </p>
                    </div>
                    <Button
                      variant={e.mine ? "secondary" : "primary"}
                      aria-pressed={e.mine}
                      disabled={e.full && !e.mine}
                      onClick={() => toggle(e)}
                    >
                      {e.mine ? (
                        <>
                          <Check className="h-4 w-4 text-success" /> Going
                        </>
                      ) : e.full ? (
                        "Full"
                      ) : (
                        "RSVP"
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={card} aria-labelledby="news-h">
            <h2 id="news-h" className="flex items-center gap-2 text-base font-semibold">
              <Megaphone className="h-4 w-4 text-muted-foreground" />
              Announcements
            </h2>
            <ul className="mt-4 divide-y">
              {NEWS.map((n) => (
                <li key={n.title} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-medium">{n.title}</h3>
                    <span className="shrink-0 text-xs text-muted-foreground">{n.when}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{n.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className={card} aria-labelledby="lb-h">
          <h2 id="lb-h" className="text-base font-semibold">Weekly leaderboard</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ranked by learning hours this week.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Members ranked by learning hours this week</caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-2 pr-2 font-medium">Rank</th>
                  <th scope="col" className="py-2 font-medium">Member</th>
                  <th scope="col" className="py-2 text-right font-medium">Hours</th>
                  <th scope="col" className="py-2 pl-3 text-right font-medium">Streak</th>
                </tr>
              </thead>
              <tbody>
                {LEADERS.map((l, i) => (
                  <tr key={l.name} className={cn("border-b last:border-0", l.name === user.name && "bg-chip-purple font-medium text-chip-purple-fg")}>
                    <td className="py-2.5 pl-2 pr-2 tabular-nums">{i + 1}</td>
                    <td className="py-2.5">{l.name}{l.name === user.name ? " (you)" : ""}</td>
                    <td className="py-2.5 text-right tabular-nums">{l.hours}</td>
                    <td className="py-2.5 pl-3 pr-2 text-right tabular-nums">{l.streak} days</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Sample members for the prototype.</p>
        </section>
      </div>
    </div>
  );
}
