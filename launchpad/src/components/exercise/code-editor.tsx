"use client";

import { useLayoutEffect, useRef } from "react";
import { highlightJs } from "@/lib/highlight";

const shared = "whitespace-pre-wrap break-words p-4 font-mono text-[13px] leading-6 [tab-size:2]";

/** A textarea laid over a highlighted copy of the same text. */
export function CodeEditor({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = el.scrollHeight + "px";
  }, [value]);

  return (
    <div className="relative min-h-[280px]">
      <pre
        aria-hidden="true"
        className={shared + " pointer-events-none m-0"}
        dangerouslySetInnerHTML={{ __html: highlightJs(value) + "\n" }}
      />
      <textarea
        ref={ref}
        aria-label={label}
        value={value}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Tab") {
            e.preventDefault();
            const el = e.currentTarget;
            const { selectionStart: s, selectionEnd: en } = el;
            onChange(value.slice(0, s) + "  " + value.slice(en));
            requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
          }
        }}
        className={shared + " absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none"}
      />
    </div>
  );
}

export function ReadOnlyCode({ code }: { code: string }) {
  return (
    <pre
      className={shared + " m-0 min-h-[280px]"}
      dangerouslySetInnerHTML={{ __html: highlightJs(code) }}
    />
  );
}
