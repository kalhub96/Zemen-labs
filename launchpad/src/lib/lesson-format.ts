// The lesson text dialect. Pure functions only, so it can be tested and never produces raw HTML.
export type Block =
  | { type: "h2" | "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "callout"; kind: "Tip" | "Note" | "Warning"; text: string }
  | { type: "code"; lang: string; text: string }
  | { type: "live"; text: string }
  | { type: "video"; id: string; caption: string };

export type Inline = { type: "text" | "code" | "bold"; text: string } | { type: "link"; text: string; href: string };

const FENCE = /^```\s*([\w+-]*)\s*$/;
const YT = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})(?:[&?#].*)?$/;

/** Returns the 11 character YouTube id, or null for anything else. Only YouTube is embedded. */
export const youtubeId = (url: string) => YT.exec(url.trim())?.[1] ?? null;

export function parseLesson(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ type: "p", text: para.join(" ") });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = FENCE.exec(line);
    if (fence) {
      flush();
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i]!)) body.push(lines[i++]!);
      const lang = (fence[1] ?? "").toLowerCase();
      const text = body.join("\n");
      out.push(lang === "live" ? { type: "live", text } : { type: "code", lang: lang || "text", text });
      continue;
    }
    if (line.trim() === "") {
      flush();
      continue;
    }
    const video = /^@video\s+(\S+)(?:\s*\|\s*(.*))?$/.exec(line.trim());
    if (video) {
      flush();
      const id = youtubeId(video[1]!);
      if (id) out.push({ type: "video", id, caption: (video[2] ?? "").trim() });
      continue;
    }
    const h = /^(##|###)\s+(.*)$/.exec(line);
    if (h) {
      flush();
      out.push({ type: h[1] === "##" ? "h2" : "h3", text: h[2]!.trim() });
      continue;
    }
    const callout = /^>\s*(Tip|Note|Warning):\s*(.*)$/.exec(line);
    if (callout) {
      flush();
      out.push({ type: "callout", kind: callout[1] as "Tip" | "Note" | "Warning", text: callout[2]! });
      continue;
    }
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^\d+\.\s+(.*)$/.exec(line);
    if (ul || ol) {
      flush();
      const type = ul ? "ul" : "ol";
      const last = out[out.length - 1];
      const item = (ul ?? ol)![1]!;
      if (last && last.type === type) last.items.push(item);
      else out.push({ type, items: [item] });
      continue;
    }
    para.push(line.trim());
  }
  flush();
  return out;
}

const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > at) out.push({ type: "text", text: text.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ type: "code", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "bold", text: m[2] });
    else out.push({ type: "link", text: m[3]!, href: m[4]! });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ type: "text", text: text.slice(at) });
  return out;
}

/** The page that runs inside the sandboxed frame. Console output is sent to the parent window. */
export function liveDocument(code: string, channel: string): string {
  const bridge = `<script>(function(){var c=${JSON.stringify(channel)};function s(t,a){try{parent.postMessage({c:c,t:t,m:Array.prototype.map.call(a,function(x){try{return typeof x==='string'?x:JSON.stringify(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}}['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){s(k,arguments);o.apply(console,arguments)}});window.addEventListener('error',function(e){s('error',[e.message])});window.addEventListener('unhandledrejection',function(e){s('error',[String(e.reason)])})})();<\/script>`;
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,sans-serif;padding:12px;line-height:1.5;color:#1b2430}</style>${bridge}${code}`;
}
