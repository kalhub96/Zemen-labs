"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function Feedback({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  if (ok === null) return null;
  return (
    <p
      role="status"
      className={cn(
        "mt-3 flex items-start gap-2 rounded-[8px] p-2.5 text-sm",
        ok ? "bg-chip-green text-chip-green-fg" : "bg-chip-red text-chip-red-fg",
      )}
    >
      {ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <X className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

const card = "rounded-[12px] border bg-card p-5";

function MultipleChoice() {
  const options = [
    "Only the current value",
    "An array with the current value and a function to update it",
    "A promise",
    "An object with get and set methods",
  ];
  const [pick, setPick] = useState<number | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <section className={card} aria-labelledby="mc-h">
      <h3 id="mc-h" className="text-sm font-semibold">Multiple choice</h3>
      <fieldset className="mt-2">
        <legend className="text-sm text-muted-foreground">What does useState return?</legend>
        <div className="mt-2 space-y-1.5">
          {options.map((o, i) => (
            <label key={o} className="flex cursor-pointer items-start gap-2 rounded-[8px] border p-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-chip-purple">
              <input
                type="radio"
                name="mc"
                checked={pick === i}
                onChange={() => {
                  setPick(i);
                  setOk(null);
                }}
                className="mt-1 accent-[var(--primary)]"
              />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
      <Button className="mt-3" disabled={pick === null} onClick={() => setOk(pick === 1)}>Check answer</Button>
      <Feedback ok={ok}>{ok ? "Correct. You get the value and the setter." : "Not quite. Think about the two things you destructure."}</Feedback>
    </section>
  );
}

function FillBlank() {
  const [v, setV] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <section className={card} aria-labelledby="fb-h">
      <h3 id="fb-h" className="text-sm font-semibold">Fill in the blank</h3>
      <p className="mt-2 text-sm text-muted-foreground">Complete the line so it creates a state variable.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-[8px] bg-raised p-3 font-mono text-[13px]">
        <span>const [count, setCount] =</span>
        <input
          aria-label="Blank"
          value={v}
          onChange={(e) => {
            setV(e.target.value);
            setOk(null);
          }}
          className="h-8 w-28 rounded-[6px] border bg-card px-2"
        />
        <span>(0);</span>
      </div>
      <Button className="mt-3" disabled={!v.trim()} onClick={() => setOk(v.trim() === "useState")}>Check answer</Button>
      <Feedback ok={ok}>{ok ? "Correct." : "Not yet. Which hook creates state?"}</Feedback>
    </section>
  );
}

function SqlExercise() {
  const [q, setQ] = useState("SELECT name FROM members;");
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle");
  return (
    <section className={card} aria-labelledby="sql-h">
      <h3 id="sql-h" className="text-sm font-semibold">SQL</h3>
      <p className="mt-2 text-sm text-muted-foreground">List the name of every row in the members table.</p>
      <textarea
        aria-label="SQL query"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setState("idle");
        }}
        rows={3}
        spellCheck={false}
        className="mt-2 w-full rounded-[8px] border bg-raised p-3 font-mono text-[13px]"
      />
      <Button className="mt-3" onClick={() => setState(/^\s*select\s+name\s+from\s+members\s*;?\s*$/i.test(q) ? "ok" : "bad")}>Run query</Button>
      {state === "ok" ? (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground"><th className="py-1.5 font-medium">name</th></tr>
          </thead>
          <tbody>
            {["Dawit Alemu", "Hana Tesfaye", "Samuel Bekele"].map((n) => (
              <tr key={n} className="border-b last:border-0"><td className="py-1.5">{n}</td></tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <Feedback ok={state === "idle" ? null : state === "ok"}>
        {state === "ok" ? "Correct. This is a simulated result." : "Try selecting the name column from the members table."}
      </Feedback>
    </section>
  );
}

function TerminalChallenge() {
  const [cmd, setCmd] = useState("");
  const [out, setOut] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cmd.trim().replace(/\s+/g, " ");
    if (c === "ls -la" || c === "ls -al") {
      setOut({
        ok: true,
        lines: ["drwxr-xr-x  4 dawit dawit 4096 Dec 14 .", "drwxr-xr-x 12 dawit dawit 4096 Dec 14 ..", "-rw-r--r--  1 dawit dawit  220 Dec 14 .bashrc", "-rw-r--r--  1 dawit dawit   96 Dec 14 notes.txt"],
      });
    } else {
      setOut({ ok: false, lines: ["That command does not list all files with details. Try again."] });
    }
  };
  return (
    <section className={card} aria-labelledby="term-h">
      <h3 id="term-h" className="text-sm font-semibold">Terminal challenge</h3>
      <p className="mt-2 text-sm text-muted-foreground">List all files, including hidden ones, with details.</p>
      <form onSubmit={submit} className="mt-2 flex items-center gap-2 rounded-[8px] bg-raised p-3 font-mono text-[13px]">
        <span aria-hidden="true">$</span>
        <input aria-label="Command" value={cmd} onChange={(e) => setCmd(e.target.value)} className="h-8 min-w-0 flex-1 rounded-[6px] border bg-card px-2" />
        <Button type="submit">Run</Button>
      </form>
      {out ? (
        <pre className="mt-3 overflow-x-auto rounded-[8px] bg-raised p-3 font-mono text-xs">{out.lines.join("\n")}</pre>
      ) : null}
      <Feedback ok={out ? out.ok : null}>{out?.ok ? "Correct. This is simulated output." : "Not the right command yet."}</Feedback>
    </section>
  );
}

export function Variants() {
  return (
    <section aria-labelledby="variants-h">
      <h2 id="variants-h" className="mb-3 text-base font-semibold">Other exercise types</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <MultipleChoice />
        <FillBlank />
        <SqlExercise />
        <TerminalChallenge />
      </div>
    </section>
  );
}
