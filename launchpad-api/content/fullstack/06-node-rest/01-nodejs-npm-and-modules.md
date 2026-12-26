---
title: Node.js, npm and ES modules
minutes: 30
---
Node.js lets you run JavaScript outside the browser, on your own computer or on a server. Most back ends for web and mobile apps are built this way. In this lesson you will install Node 22, run scripts, use ES modules, install packages with npm and understand `package.json`.

## What Node.js is

JavaScript was made for browsers. A browser has a JavaScript engine (Chrome's is called V8) and gives your code things like `document` and `window`. **Node.js** takes the same V8 engine and puts it in a normal program. It does not give you `document`. It gives you tools a server needs: read files, open network ports, talk to databases.

So the language is the same. The environment is different.

- In the browser: `document`, `window`, `localStorage`, the DOM.
- In Node: `process`, `fs` (files), `http` (network), `path`, `os`.
- Both: `fetch`, `console`, `setTimeout`, `Promise`, `JSON`, `URL`.

Why a back end at all? A browser app cannot keep secrets, cannot be trusted with other users' data and cannot share data between users. A server can. In this course you will build a server that your React app (or a phone app) talks to over HTTP.

> Note: Node is not a framework and not a language. It is a runtime, a program that runs JavaScript.

## Install Node 22

Download the LTS (Long Term Support) version from nodejs.org. This course uses Node 22. On Ubuntu you can also use a version manager such as nvm. Then check the install:

```bash
node --version
npm --version
```

```text
v22.12.0
10.9.0
```

Your numbers can be higher. The first number after `v` must be 22 or more. `npm` came with Node. It is the package manager, which we cover below.

### The REPL

Type `node` alone and you get the REPL (read, evaluate, print, loop), a place to try one line at a time.

```bash
node
```

```text
Welcome to Node.js v22.12.0.
Type ".help" for more information.
> 2 + 3
5
> .exit
```

## Running a script

Create a folder and a file.

```bash
mkdir cafe-api
cd cafe-api
```

Save this as `hello.js`:

```js
const menu = ["coffee", "tea", "cake"];

console.log("Cafe menu:");
for (const item of menu) {
  console.log("-", item);
}
```

Run it with `node` and the file name:

```bash
node hello.js
```

```text
Cafe menu:
- coffee
- tea
- cake
```

`console.log` prints to the terminal. When Node reaches the end of the file and has nothing else to wait for, the program stops. A server is different: it keeps waiting for requests, so it keeps running until you press `Ctrl+C`.

### Watch mode

Node 22 can restart a script each time you save it:

```bash
node --watch hello.js
```

Press `Ctrl+C` to stop it. You will use `--watch` for servers later.

## ES modules

A **module** is a file that shares code with other files. Node supports two systems. The old one is CommonJS (`require`). The modern one is **ES modules** (`import` and `export`), the same syntax you used in React and TypeScript. This course uses ES modules only.

To turn them on, put `"type": "module"` in `package.json` (shown in the next section). Then you can write this.

`math.js`:

```js
export function add(a, b) {
  return a + b;
}

export const TAX_RATE = 0.15;

export default function priceWithTax(price) {
  return price + price * TAX_RATE;
}
```

`app.js`:

```js
import priceWithTax, { add, TAX_RATE } from "./math.js";

console.log(add(2, 3));
console.log(priceWithTax(100));
console.log(TAX_RATE);
```

```text
5
115
0.15
```

Rules:

- A file can have many named exports (`export const`) and one default export.
- Named imports go in braces and must match the name. The default import has no braces and can have any name.
- For your own files you must write the path starting with `./` and the **full file name with `.js`**. Some bundlers let you skip it. Node does not.
- For installed packages and built in modules you write only the name: `import express from "express"`.
- Built in modules can use the `node:` prefix: `import fs from "node:fs"`. The prefix makes it clear it is not a package from npm. Use it always.

### Top level await

In an ES module you can use `await` outside a function:

```js
const response = await fetch("https://example.com");
console.log(response.status);
```

> Tip: Node 22 has `fetch` built in. You do not need a package for it.

### File paths in ES modules

`__dirname` and `__filename` do not exist in ES modules. Use these instead:

```js
console.log(import.meta.dirname);
console.log(import.meta.filename);
```

```text
/home/abel/cafe-api
/home/abel/cafe-api/app.js
```

## npm and package.json

**npm** installs packages, which are pieces of code written by other people. Packages live on the npm registry. Start every project with:

```bash
npm init -y
```

This creates `package.json`, the description of your project. Open it and add the `type` line:

```json
{
  "name": "cafe-api",
  "version": "1.0.0",
  "description": "",
  "type": "module",
  "scripts": {
    "start": "node app.js",
    "dev": "node --watch app.js"
  }
}
```

Parts of this file:

- `name` and `version`: who the project is.
- `type`: `"module"` means every `.js` file is an ES module.
- `scripts`: short names for commands. Run `npm run dev` or, for `start` and `test`, just `npm start` and `npm test`.
- `dependencies`: packages your app needs to run. npm adds this list for you.
- `devDependencies`: packages you need only while developing, such as test tools.

### Installing a package

```bash
npm install express
```

```text
added 65 packages, and audited 66 packages in 3s
found 0 vulnerabilities
```

Three things changed:

1. `package.json` gets `"dependencies": { "express": "^5.1.0" }`. The `^` means "this version or a newer one with the same major number".
2. A `node_modules` folder appears with the package and everything it needs. It can hold thousands of files.
3. `package-lock.json` appears. It records the exact versions installed, so your team gets the same ones.

For a tool needed only in development:

```bash
npm install --save-dev vitest
```

To remove a package: `npm uninstall express`.

### node_modules and Git

Never commit `node_modules`. It is big and anyone can rebuild it from `package.json`. Add a `.gitignore` file:

```text
node_modules
.env
```

When a friend clones your repository they run one command:

```bash
npm install
```

npm reads `package.json` and `package-lock.json` and rebuilds `node_modules`. Do commit both of those two files.

### Running installed code

```js
import express from "express";

console.log(typeof express);
```

```text
function
```

## Common mistakes

1. Forgetting `"type": "module"` and using `import`. Older Node versions fail with `SyntaxError: Cannot use import statement outside a module`. Add `"type": "module"` to `package.json`.
2. Using `require` in an ES module: `ReferenceError: require is not defined in ES module scope, you can use import instead`. Replace it with `import`.
3. Leaving out the file extension: `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/abel/cafe-api/math' imported from /home/abel/cafe-api/app.js`. Write `"./math.js"`.
4. Running `node` in the wrong folder: `Error: Cannot find module '/home/abel/app.js'`. Use `pwd` and `ls` to check where you are.
5. Importing a package you did not install: `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express' imported from ...`. Run `npm install express`.

> Warning: Do not run `npm install` with `sudo`. It can break file permissions in your project.

## Try it

1. Make a folder `cafe-api`, run `npm init -y`, and add `"type": "module"` to `package.json`.
2. Create `prices.js` that exports a function `withVat(price)` returning the price plus 15 percent.
3. Create `app.js` that imports it and prints the price of coffee at 40 birr.
4. Add scripts `start` and `dev` and run `npm run dev`.

Expected output:

```text
> cafe-api@1.0.0 dev
> node --watch app.js

Coffee costs 46 ETB
Completed running 'app.js'
```

Change the price in `app.js`, save, and watch it run again.

## Exercises

1. Write `greet.js` with a named export `greet(name)` and run it from `main.js`. Then remove the `.js` from the import path and read the error.
2. Install the package `dayjs`, import it, and print today's date with `dayjs().format("YYYY-MM-DD")`.
3. Add a script `"hello": "node hello.js"` and run it. Then add `"test": "node --test"` and check what `npm test` does with no test files.

## Quick check

- What is Node.js? Answer: A runtime that runs JavaScript outside the browser, using the V8 engine.
- Which file lists your dependencies and scripts? Answer: `package.json`.
- Why do we not commit `node_modules`? Answer: It is large and can be rebuilt from `package.json` and `package-lock.json` with `npm install`.

## Recap

- Node runs JavaScript outside the browser with tools for files, network and the system.
- Use ES modules: `"type": "module"`, `import` and `export`, and write `./file.js` with the extension.
- `npm init -y` creates `package.json`, and `npm install name` adds a package, `node_modules` and a lock file.
- Scripts in `package.json` give short commands: `npm start`, `npm run dev`.
- Never commit `node_modules` or secrets.
