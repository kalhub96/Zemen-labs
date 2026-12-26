---
title: Built in modules and async work
minutes: 35
---
Node comes with many modules that you do not need to install. In this lesson you will read and write files with `fs/promises`, build paths with `path`, react to events, read settings from `process.env` and `.env` files, and use `async` and `await` the way Node programs do.

## Why Node is asynchronous

Reading a file or asking a database for data takes time. If Node waited and did nothing else, one slow request would block every other user. So Node starts the slow job, moves on, and comes back when the job is done. This style is called **asynchronous**.

A **Promise** is an object that stands for a result that is not ready yet. It ends in one of two ways: fulfilled with a value or rejected with an error. With `async` and `await` you write asynchronous code that reads from top to bottom.

```js
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log("start");
  await wait(1000);
  console.log("one second later");
}

main();
```

```text
start
one second later
```

Rules to remember:

- `await` only works inside an `async` function, or at the top level of an ES module.
- An `async` function always returns a Promise.
- A rejected Promise that you `await` throws an error. Catch it with `try` and `catch`.

## Files with fs/promises

The `node:fs/promises` module reads and writes files and returns Promises.

```js
import { readFile, writeFile, appendFile } from "node:fs/promises";

await writeFile("notes.txt", "Buy coffee beans\n");
await appendFile("notes.txt", "Clean the machine\n");

const text = await readFile("notes.txt", "utf8");
console.log(text);
```

```text
Buy coffee beans
Clean the machine

```

Line by line:

- `writeFile(path, text)` creates the file or replaces it.
- `appendFile` adds to the end.
- `readFile(path, "utf8")` returns the text. Without `"utf8"` you get a raw Buffer of bytes.

### Reading and writing JSON

Most small data files are JSON.

```js
import { readFile, writeFile } from "node:fs/promises";

const students = [
  { id: 1, name: "Selam", mark: 88 },
  { id: 2, name: "Dawit", mark: 72 },
];

await writeFile("students.json", JSON.stringify(students, null, 2));

const raw = await readFile("students.json", "utf8");
const loaded = JSON.parse(raw);
console.log(loaded[0].name);
console.log(loaded.length);
```

```text
Selam
2
```

`JSON.stringify(value, null, 2)` turns data into text with two space indentation. `JSON.parse` turns text back into data.

### Handling errors

```js
import { readFile } from "node:fs/promises";

try {
  const text = await readFile("missing.txt", "utf8");
  console.log(text);
} catch (error) {
  console.log(error.code);
  console.log(error.message);
}
```

```text
ENOENT
ENOENT: no such file or directory, open 'missing.txt'
```

`ENOENT` means "no entry": the file does not exist. Other common codes are `EACCES` (no permission) and `EISDIR` (it is a folder).

### Other useful fs functions

- `mkdir("data", { recursive: true })`: create a folder, and do not fail if it exists.
- `readdir("data")`: list the names inside a folder.
- `rm("old.txt")`: delete a file. `rm("dir", { recursive: true })` deletes a folder.
- `stat("a.txt")`: size and dates.
- `access("a.txt")`: throws if the file is missing.

> Warning: Do not use the old `readFileSync` inside a server request. It blocks every user while it runs. Sync versions are fine at start up or in small scripts.

## The path module

Paths differ between systems: Windows uses `\`, Linux uses `/`. The `path` module builds them correctly.

```js
import path from "node:path";

const file = path.join("data", "students", "list.json");
console.log(file);
console.log(path.basename(file));
console.log(path.extname(file));
console.log(path.dirname(file));
console.log(path.resolve("data"));
```

```text
data/students/list.json
list.json
.json
data/students
/home/abel/cafe-api/data
```

- `join` glues parts together.
- `basename`, `extname`, `dirname`: file name, extension, folder.
- `resolve` makes an absolute path from the current folder.

A file path like `"notes.txt"` is relative to where you started `node`, not to the script. To be safe, build paths from the script's own folder:

```js
import path from "node:path";

const dataFile = path.join(import.meta.dirname, "data", "students.json");
console.log(dataFile);
```

## Events

Many Node objects work with **events**: something happens and your function is called. The `EventEmitter` class is the base.

```js
import { EventEmitter } from "node:events";

const orders = new EventEmitter();

orders.on("new-order", (item, table) => {
  console.log(`Kitchen: make ${item} for table ${table}`);
});

orders.on("new-order", (item) => {
  console.log(`Cashier: add ${item} to the bill`);
});

orders.emit("new-order", "macchiato", 4);
```

```text
Kitchen: make macchiato for table 4
Cashier: add macchiato to the bill
```

- `on(name, listener)` registers a listener.
- `emit(name, ...args)` calls every listener in order, passing the arguments.
- `once(name, listener)` runs a listener one time.

Servers, streams and sockets in Node are all emitters. You will see `server.on("error", ...)` later.

## process and environment variables

The global `process` object describes the running program.

```js
console.log(process.version);
console.log(process.platform);
console.log(process.argv.slice(2));
console.log(process.cwd());
```

Run `node info.js hello 42`:

```text
v22.12.0
linux
[ 'hello', '42' ]
/home/abel/cafe-api
```

`process.argv` holds the command line words. The first two are Node and the script, so we slice them off.

`process.exit(1)` stops the program with a code. 0 means success, anything else means failure.

### Environment variables

**Environment variables** are settings that live outside your code: the port number, database address and secret keys. They stay out of your Git repository. Read them from `process.env`. Values are always strings.

```js
const port = Number(process.env.PORT) || 3000;
console.log(`Port is ${port}`);
```

```bash
PORT=4000 node app.js
```

```text
Port is 4000
```

Run it without `PORT` and you get `Port is 3000`. On Windows PowerShell use `$env:PORT=4000; node app.js`.

### .env files

Typing variables each time is tiring. Put them in a file called `.env` in your project root:

```text
PORT=4000
MONGODB_URI=mongodb://localhost:27017
JWT_SECRET=change-me-to-a-long-random-text
```

Node 22 can load it directly:

```bash
node --env-file=.env app.js
```

Or from inside the code:

```js
process.loadEnvFile();
console.log(process.env.PORT);
```

```text
4000
```

Update the scripts so everyone uses the same command:

```json
{
  "scripts": {
    "dev": "node --watch --env-file=.env app.js"
  }
}
```

> Warning: `.env` holds secrets. Put it in `.gitignore`. Commit a `.env.example` with fake values so teammates know which names to fill in.

### Fail early

If a required setting is missing, stop at start up with a clear message.

```js
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add it to .env");
  process.exit(1);
}
```

## Several Promises at once

`Promise.all` starts many jobs together and waits for all of them. It is faster than awaiting one after another.

```js
import { readFile } from "node:fs/promises";

const [a, b] = await Promise.all([
  readFile("a.txt", "utf8"),
  readFile("b.txt", "utf8"),
]);
console.log(a.length + b.length);
```

If any one rejects, `Promise.all` rejects too.

## Common mistakes

1. Forgetting `await`: `console.log(readFile("a.txt", "utf8"))` prints `Promise { <pending> }`. Add `await`.
2. Using `await` in a normal function: `SyntaxError: await is only valid in async functions and the top level bodies of modules`. Mark the function `async`.
3. Not catching a rejection. The program crashes with `Error: ENOENT: no such file or directory` and a stack trace, or with `[UnhandledPromiseRejection: ...]`. Wrap the `await` in `try` and `catch`.
4. Treating env values as numbers. `process.env.PORT + 1` gives `"40001"`, a string. Use `Number(...)`.
5. A `.env` line with spaces like `PORT = 4000`. Write `PORT=4000`.

## Try it

Write `log.js` that does the following, then run `node log.js`.

1. Create a folder `logs` (use `recursive: true`).
2. Append a line `Started at` plus `new Date().toISOString()` to `logs/app.log`.
3. Read the file back and print the number of lines.

Run it three times. Expected output after the third run:

```text
3
```

## Exercises

1. Write a script that reads `students.json` and prints the names of students with a mark of 80 or more.
2. Make a function `loadJson(file)` that returns the parsed data, or an empty array when the file does not exist (check for `ENOENT`).
3. Create an emitter `cafe` that emits `"closing"`. Add two listeners and print a message from each. Then use `once` for one of them and emit twice.

## Quick check

- What does `await` do? Answer: It pauses the async function until the Promise settles, then gives the value or throws the error.
- Are values in `process.env` strings or numbers? Answer: Always strings.
- Why keep secrets in `.env` and not in code? Answer: The file stays out of Git, and each machine can have its own values.

## Recap

- Node does slow work asynchronously. Use Promises with `async` and `await`, and `try` and `catch` for errors.
- `node:fs/promises` reads, writes and lists files. `JSON.parse` and `JSON.stringify` convert data.
- `path.join` and `import.meta.dirname` build safe paths.
- `EventEmitter` gives you `on`, `once` and `emit`.
- Read settings from `process.env`, load `.env` with `--env-file`, and never commit that file.
