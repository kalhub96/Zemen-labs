const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN =
  /(\/\/.*$)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|of|in|new|true|false|null|undefined|import|from|export|default|async|await)\b|\b(\d+(?:\.\d+)?)\b/gm;

/** Tiny JavaScript highlighter. Output is escaped HTML, safe to inject. */
export function highlightJs(code: string): string {
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    out += esc(code.slice(last, i));
    const cls = m[1]
      ? "text-muted-foreground italic"
      : m[2]
        ? "text-chip-green-fg"
        : m[3]
          ? "text-chip-purple-fg font-medium"
          : "text-chip-blue-fg";
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = i + m[0].length;
  }
  return out + esc(code.slice(last));
}
