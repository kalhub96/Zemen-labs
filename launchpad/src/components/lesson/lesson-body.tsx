"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { ExternalLink, Info, Lightbulb, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { liveDocument, parseInline, parseLesson, type Block } from "@/lib/lesson-format";
import { cn } from "@/lib/utils";

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((p, i) =>
        p.type === "code" ? (
          <code key={i} className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.875em]">{p.text}</code>
        ) : p.type === "bold" ? (
          <strong key={i}>{p.text}</strong>
        ) : p.type === "link" ? (
          <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{p.text}</a>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

const callouts = {
  Tip: { icon: Lightbulb, cls: "bg-chip-green text-chip-green-fg" },
  Note: { icon: Info, cls: "bg-chip-blue text-chip-blue-fg" },
  Warning: { icon: TriangleAlert, cls: "bg-chip-amber text-chip-amber-fg" },
} as const;

function Video({ id, caption }: { id: string; caption: string }) {
  return (
    <figure className="my-6">
      <div className="aspect-video overflow-hidden rounded-[12px] border bg-raised">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={caption || "Video"}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full"
        />
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{caption || "Watch this video"}</span>
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
          Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </figcaption>
    </figure>
  );
}

type Line = { t: string; m: string };

/** An editable example. It runs in a sandboxed frame without access to the site, its cookies or the network. */
function Live({ initial }: { initial: string }) {
  const channel = useId();
  const [code, setCode] = useState(initial);
  const [run, setRun] = useState(initial);
  const [lines, setLines] = useState<Line[]>([]);
  const [runs, setRuns] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const srcDoc = useMemo(() => liveDocument(run, channel), [run, channel]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { c?: string; t?: string; m?: string };
      if (d?.c === channel && typeof d.m === "string") setLines((l) => [...l.slice(-49), { t: String(d.t), m: d.m! }]);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [channel]);

  const exec = () => {
    setLines([]);
    setRun(code);
    setRuns((n) => n + 1);
  };
  const reset = () => {
    setCode(initial);
    setLines([]);
    setRun(initial);
    setRuns((n) => n + 1);
  };

  return (
    <div className="my-6 overflow-hidden rounded-[12px] border">
      <div className="flex items-center justify-between gap-2 border-b bg-raised px-3 py-2">
        <span className="text-xs font-medium text-muted-foreground">Try it yourself. Edit the code and press Run.</span>
        <div className="flex gap-2">
          <Button onClick={reset}><RotateCcw className="h-4 w-4" />Reset</Button>
          <Button variant="primary" onClick={exec}><Play className="h-4 w-4" />Run</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <textarea
          aria-label="Code editor"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") exec();
            if (e.key === "Tab" && !e.shiftKey) {
              e.preventDefault();
              const el = e.currentTarget;
              const at = el.selectionStart;
              setCode(code.slice(0, at) + "  " + code.slice(el.selectionEnd));
              requestAnimationFrame(() => el.setSelectionRange(at + 2, at + 2));
            }
          }}
          spellCheck={false}
          rows={Math.min(18, Math.max(8, code.split("\n").length + 1))}
          className="block w-full resize-y border-b bg-background p-3 font-mono text-[13px] leading-6 [tab-size:2] md:border-b-0 md:border-r"
        />
        <iframe
          key={runs}
          ref={frame}
          title="Result"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-full min-h-[200px] w-full bg-white"
        />
      </div>
      {lines.length ? (
        <pre aria-label="Console" className="max-h-40 overflow-auto border-t bg-raised p-3 font-mono text-xs leading-5">
          {lines.map((l, i) => (
            <span key={i} className={cn("block", l.t === "error" && "text-error", l.t === "warn" && "text-chip-amber-fg")}>{l.m}</span>
          ))}
        </pre>
      ) : null}
    </div>
  );
}

function Render({ b }: { b: Block }) {
  switch (b.type) {
    case "h2":
      return <h2 className="mb-2 mt-8 text-xl font-semibold tracking-tight">{b.text}</h2>;
    case "h3":
      return <h3 className="mb-1 mt-6 text-base font-semibold">{b.text}</h3>;
    case "p":
      return <p className="my-3 leading-7"><Inline text={b.text} /></p>;
    case "ul":
      return <ul className="my-3 list-disc space-y-1 pl-6 leading-7">{b.items.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ul>;
    case "ol":
      return <ol className="my-3 list-decimal space-y-1 pl-6 leading-7">{b.items.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ol>;
    case "callout": {
      const { icon: Icon, cls } = callouts[b.kind];
      return (
        <p className={cn("my-4 flex gap-3 rounded-[10px] px-4 py-3 text-sm leading-6", cls)}>
          <Icon className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong>{b.kind}: </strong><Inline text={b.text} /></span>
        </p>
      );
    }
    case "code":
      return (
        <pre className="my-4 overflow-x-auto rounded-[10px] border bg-raised p-4 font-mono text-[13px] leading-6" tabIndex={0}>
          <code>{b.text}</code>
        </pre>
      );
    case "live":
      return <Live initial={b.text} />;
    case "video":
      return <Video id={b.id} caption={b.caption} />;
  }
}

export function LessonBody({ text }: { text: string }) {
  const blocks = useMemo(() => parseLesson(text), [text]);
  return (
    <div>
      {blocks.map((b, i) => (
        <Render key={i} b={b} />
      ))}
    </div>
  );
}
