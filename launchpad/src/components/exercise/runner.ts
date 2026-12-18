export type TestCase = { name: string; input: number[]; expected: number };
export type Result = { name: string; pass: boolean; message?: string };
export type RunOutput = { ok: true; results: Result[] } | { ok: false; error: string };

export const TESTS: TestCase[] = [
  { name: "returns 0 for an empty list", input: [], expected: 0 },
  { name: "ignores negative numbers", input: [-1, -2], expected: 0 },
  { name: "works with a single number", input: [5], expected: 5 },
  { name: "adds all the positive numbers", input: [1, 2, 3], expected: 6 },
];

const WORKER_SOURCE = `
self.onmessage = (e) => {
  const { code, tests } = e.data;
  let fn;
  try {
    fn = new Function(code + "\\n;return typeof sumPositive === 'function' ? sumPositive : undefined;")();
  } catch (err) {
    self.postMessage({ ok: false, error: String(err) });
    return;
  }
  if (!fn) {
    self.postMessage({ ok: false, error: "sumPositive is not defined. Keep the function name sumPositive." });
    return;
  }
  const results = tests.map((t) => {
    try {
      const got = fn(t.input.slice());
      const pass = got === t.expected;
      return { name: t.name, pass, message: pass ? undefined : "Expected " + t.expected + " but got " + String(got) };
    } catch (err) {
      return { name: t.name, pass: false, message: String(err) };
    }
  });
  self.postMessage({ ok: true, results });
};
`;

/** Runs the learner's code in a Web Worker so an infinite loop cannot freeze the page. */
export function runTests(code: string, timeoutMs = 1500): Promise<RunOutput> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const finish = (out: RunOutput) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(out);
    };
    const timer = setTimeout(
      () => finish({ ok: false, error: "Your code took too long to finish. Check for an infinite loop." }),
      timeoutMs,
    );
    worker.onmessage = (e: MessageEvent<RunOutput>) => finish(e.data);
    worker.onerror = (e) => finish({ ok: false, error: e.message || "Something went wrong while running your code." });
    worker.postMessage({ code, tests: TESTS });
  });
}
