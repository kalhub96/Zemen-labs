"use client";

import { useState } from "react";
import { Check, FileCode2, Lightbulb, Play, RotateCcw, Send, Terminal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { CodeEditor, ReadOnlyCode } from "./code-editor";
import { runTests, type Result } from "./runner";

const STARTER = `function sumPositive(numbers) {
  let total = 0;
  for (const n of numbers) {
    if (n > 0) {
      total = n;
    }
  }
  return total;
}
`;

const UTILS = `// Optional helper. Copy it into index.js if you want to use it.
const isPositive = (n) => n > 0;
`;

const TESTS_FILE = `// Read only. These are the checks that run on your code.
sumPositive([])         // expect 0
sumPositive([-1, -2])   // expect 0
sumPositive([5])        // expect 5
sumPositive([1, 2, 3])  // expect 6
`;

const HINTS = [
  "Think about what happens to total each time the loop finds a positive number.",
  "Right now total is replaced by n. You want to add n to the value total already has.",
  "Change total = n to total += n.",
];

const FILES = ["index.js", "utils.js", "tests.js"] as const;

export function ExerciseView() {
  const [code, setCode] = useState(STARTER);
  const [file, setFile] = useState<(typeof FILES)[number]>("index.js");
  const [hints, setHints] = useState(0);
  const [results, setResults] = useState<Result[] | null>(null);
  const [logs, setLogs] = useState<string[]>(["Press Run code to test your solution."]);
  const [running, setRunning] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const passed = results?.filter((r) => r.pass).length ?? 0;
  const allPassed = results !== null && passed === results.length;

  const run = async (submit = false) => {
    setRunning(true);
    setSubmitted(false);
    setLogs(["> Running 4 tests..."]);
    const out = await runTests(code);
    if (!out.ok) {
      setResults(null);
      setLogs(["> Running 4 tests...", "Error: " + out.error]);
    } else {
      setResults(out.results);
      const p = out.results.filter((r) => r.pass).length;
      setLogs([
        "> Running 4 tests...",
        `${p} passed, ${out.results.length - p} failed`,
        ...(submit && p === out.results.length ? ["Solution submitted."] : []),
      ]);
      if (submit && p === out.results.length) setSubmitted(true);
    }
    setRunning(false);
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted-foreground">JavaScript Essentials · Functions</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sum the positive numbers</h1>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Description */}
        <aside className="space-y-5 rounded-[12px] border bg-card p-5" aria-label="Exercise description">
          <section>
            <h2 className="text-base font-semibold">The task</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Finish the function <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.9em]">sumPositive</code>.
              It takes a list of numbers and returns the sum of only the positive ones. Negative numbers and zero are
              ignored. An empty list returns 0.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold">Learning objective</h2>
            <p className="mt-2 text-sm text-muted-foreground">Use a loop and a condition to build up a result.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold">Hints</h2>
            <ol className="mt-2 space-y-2 text-sm">
              {HINTS.slice(0, hints).map((h, i) => (
                <li key={h} className="rounded-[8px] bg-chip-amber p-3 text-chip-amber-fg">
                  <span className="font-medium">Hint {i + 1}.</span> {h}
                </li>
              ))}
            </ol>
            <Button
              className="mt-3 w-full"
              disabled={hints >= HINTS.length}
              onClick={() => setHints((h) => Math.min(HINTS.length, h + 1))}
            >
              <Lightbulb className="h-4 w-4" />
              {hints >= HINTS.length ? "No more hints" : `Show hint ${hints + 1} of ${HINTS.length}`}
            </Button>
          </section>
        </aside>

        {/* IDE */}
        <section className="min-w-0 overflow-hidden rounded-[12px] border bg-card" aria-label="Code editor">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2">
            <div role="tablist" aria-label="Files" className="flex gap-1">
              {FILES.map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={file === f}
                  onClick={() => setFile(f)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 font-mono text-xs transition-colors",
                    file === f ? "bg-chip-purple text-chip-purple-fg" : "text-muted-foreground hover:bg-raised",
                  )}
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {f}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => run(false)} disabled={running}>
                <Play className="h-4 w-4" />
                Run code
              </Button>
              <Button
                onClick={() => {
                  setCode(STARTER);
                  setResults(null);
                  setSubmitted(false);
                  setLogs(["Code reset to the starting version."]);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Reset code
              </Button>
              <Button variant="primary" onClick={() => run(true)} disabled={running}>
                <Send className="h-4 w-4" />
                Submit solution
              </Button>
            </div>
          </div>

          <div className="bg-background">
            {file === "index.js" ? (
              <CodeEditor value={code} onChange={setCode} label="index.js editor" />
            ) : file === "utils.js" ? (
              <ReadOnlyCode code={UTILS} />
            ) : (
              <ReadOnlyCode code={TESTS_FILE} />
            )}
          </div>

          <div className="border-t">
            <h2 className="flex items-center gap-2 px-4 pt-3 text-xs font-medium text-muted-foreground">
              <Terminal className="h-3.5 w-3.5" /> Console
            </h2>
            <div className="min-h-[72px] space-y-0.5 px-4 pb-3 pt-1 font-mono text-xs" aria-live="polite">
              {logs.map((l, i) => (
                <p key={i} className={l.startsWith("Error") ? "text-error" : "text-foreground"}>
                  {l}
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>

      {results ? (
        <section className="rounded-[12px] border bg-card p-5" aria-label="Test results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Test results</h2>
            <Chip tone={allPassed ? "green" : "red"}>
              {passed} of {results.length} passed
            </Chip>
          </div>
          {allPassed ? (
            <p className="mt-4 flex items-center gap-2 rounded-[8px] bg-chip-green p-3 text-sm font-medium text-chip-green-fg" role="status">
              <Check className="h-4 w-4" />
              All tests passed. {submitted ? "Your solution is submitted." : "Press Submit solution to save it."}
            </p>
          ) : null}
          <ul className="mt-4 space-y-2">
            {results.map((r) => (
              <li
                key={r.name}
                className={cn(
                  "flex items-start gap-3 rounded-[8px] border p-3 text-sm",
                  r.pass ? "" : "border-error/40 bg-chip-red",
                )}
              >
                {r.pass ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                )}
                <div>
                  <p className={cn("font-medium", !r.pass && "text-chip-red-fg")}>{r.name}</p>
                  {r.message ? <p className="mt-0.5 font-mono text-xs text-chip-red-fg">{r.message}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
