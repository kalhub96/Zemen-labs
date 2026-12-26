---
title: TypeScript in real projects
minutes: 40
---
So far you ran single files. Real projects have many files, outside libraries, a build step and a configuration file. In this lesson you will configure `tsconfig.json`, install type definitions with `@types` packages, type a React component and an Express handler, and build a small typed project from an empty folder to a running program.

## The tsconfig.json file

`tsconfig.json` tells the TypeScript compiler (`tsc`) which files to read, how strict to be and where to write the output. Create one with:

```bash
npx tsc --init
```

The generated file has many commented options. A small, useful version looks like this:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

Here is what each option does:

- `target`: which version of JavaScript to produce. `ES2022` is safe for Node 22 and modern browsers.
- `module`: which module system the output uses. `NodeNext` follows how current Node.js loads files. Browser bundlers such as Vite use `ESNext` instead.
- `moduleResolution`: how `import` paths are found. Keep it matching `module`.
- `outDir`: the folder for the compiled `.js` files, here `dist`.
- `rootDir`: the folder that holds your source, here `src`. The folder structure is copied into `outDir`.
- `strict`: turns on a group of strict checks. Always use it.
- `esModuleInterop`: lets you write `import express from "express"` for older packages.
- `skipLibCheck`: skips checking `.d.ts` files of libraries. It saves time and avoids errors you cannot fix.
- `include`: which folders to compile.

### What strict includes

`"strict": true` switches on several checks together. The two you meet most often are `noImplicitAny` (a parameter with no type is an error) and `strictNullChecks` (`null` and `undefined` are not allowed everywhere). These are the errors you saw in earlier lessons. Starting a new project without `strict` means you will have to fix thousands of problems later.

> Warning: If an option has a wrong value, `tsc` prints `error TS5023: Unknown compiler option 'strct'.` Check the spelling and the quotes. JSON does not allow trailing commas.

### Other useful options

- `noEmit`: check types only and write no files. Good when another tool, such as Vite, builds the code.
- `jsx`: how to compile JSX, for example `"react-jsx"` for React 19.
- `lib`: which built-in type definitions to load, for example `["ES2022", "DOM"]` for browser code.

## Type definitions and @types

Plain JavaScript libraries do not carry types. A **declaration file** ends with `.d.ts` and describes the types of a library without any code. Many libraries include their own. For others, the community publishes the types as a package whose name starts with `@types/`. Install them as development dependencies, because they are needed only while you write code.

```bash
npm install express
npm install --save-dev typescript @types/node @types/express
```

If you import a library without its types, the compiler complains:

```text
error TS7016: Could not find a declaration file for module 'express'. 'node_modules/express/index.js' implicitly has an 'any' type.
```

The message even suggests the fix: `Try npm i --save-dev @types/express`. Common ones:

- `@types/node`: types for Node itself, such as `process`, `fs` and `path`.
- `@types/express`: types for Express.
- `@types/react` and `@types/react-dom`: types for React. Vite and Next.js templates add them for you.

> Tip: Before installing, check whether the library already ships types. Libraries such as Zod, Axios and Vite include theirs, so `@types/zod` does not exist.

## Typing a React component

A React component is a function that takes a props object and returns JSX. Type the props with an interface or a type alias. This uses the React you know from the React course, saved in a `.tsx` file.

```tsx
interface MenuCardProps {
  name: string;
  price: number;
  available?: boolean;
  onOrder: (name: string) => void;
}

export function MenuCard({ name, price, available = true, onOrder }: MenuCardProps) {
  return (
    <li>
      <strong>{name}</strong> {price} ETB
      <button disabled={!available} onClick={() => onOrder(name)}>
        Order
      </button>
    </li>
  );
}
```

What to notice:

- The props are described once, in `MenuCardProps`. The destructured parameter uses that type.
- `available?` is optional, so callers may leave it out, and the default `true` handles that.
- `onOrder` is a function type from lesson 4.
- No return type is needed. TypeScript infers the JSX result.

Using it wrongly is caught at once:

```tsx
<MenuCard name="Tea" price="15" onOrder={() => {}} />
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

### Typing state

`useState` infers its type from the first value. Give a type when the first value does not show it.

```tsx
import { useState } from "react";

function Search() {
  const [query, setQuery] = useState("");                  // string
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <input
      value={query}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
    />
  );
}
```

`useState<string | null>(null)` says the state starts as `null` and later holds a string. Without the angle brackets, the state would be typed as just `null`. 

## Typing an Express handler

Express is the Node.js web library from the Node course. With `@types/express`, import the types `Request` and `Response`.

```ts
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.use(express.json());

interface Item {
  id: number;
  name: string;
}

const items: Item[] = [{ id: 1, name: "Tea" }];

app.get("/items/:id", (req: Request<{ id: string }>, res: Response<Item | { error: string }>) => {
  const item = items.find((i) => i.id === Number(req.params.id));
  if (!item) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(item);
});

app.listen(3000);
```

Line by line:

- `Request<{ id: string }>` types the route parameters. URL parts are always strings, so `req.params.id` is a `string`, and we convert it with `Number`.
- `Response<Item | { error: string }>` types the body that `res.json` may send. Sending `res.json({ nme: "Tea" })` is now an error.
- After the `if` returns, `item` is known to be an `Item`, which is narrowing from lesson 5.
- `import type` imports only types, which vanish from the compiled code.

> Note: Data from `req.body` or an external API is not checked at run time. Types disappear after compiling, so validate untrusted input, for example with a library such as Zod, before you trust it.

## A small project from start to run

Let us build a tiny typed program and run it. Work in a new folder.

1. Create the project and install tools.

```bash
mkdir cafe-ts
cd cafe-ts
npm init -y
npm install --save-dev typescript @types/node tsx
npx tsc --init
```

2. Replace the contents of `tsconfig.json` with the small version shown earlier, then create `src/index.ts`:

```ts
interface Order {
  table: number;
  items: string[];
}

function summary(order: Order): string {
  return `Table ${order.table}: ${order.items.join(", ")}`;
}

const order: Order = { table: 4, items: ["Tea", "Cake"] };
console.log(summary(order));
```

3. Add scripts to `package.json` and set `"type": "module"` because we chose `NodeNext`:

```json
{
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  }
}
```

4. Run it.

```bash
npm run dev
npm run build
npm start
```

```text
Table 4: Tea, Cake
Table 4: Tea, Cake
```

`npm run dev` runs the TypeScript file directly with `tsx`, which is quick for development. `npm run build` runs `tsc`, which checks all the types and writes `dist/index.js`. `npm start` runs the plain JavaScript with Node, which is how you deploy. Nothing prints during the build when there are no errors.

## Common mistakes

1. Installing `@types` as normal dependencies. It works, but they belong in `devDependencies`. Use `--save-dev`.
2. Forgetting `"type": "module"` with `NodeNext`. Symptom: `SyntaxError: Cannot use import statement outside a module` or error `TS1259`. Add the setting.
3. Running `tsc` and not seeing your files: the compiler reads only `include`, and writes to `outDir`. Check both in `tsconfig.json`.
4. Turning `strict` off to remove errors. The errors are real. Fix them one by one.

## Try it

Do the project above on your machine. Then:

1. In `src/index.ts` change `table: 4` to `table: "4"` and run `npm run build`. Expected: `error TS2322: Type 'string' is not assignable to type 'number'.` Restore the number.
2. Change `"outDir": "dist"` to `"outDir": "build"`, run the build and see which folder appears. Change it back.
3. Set `"strict": false`, then write `function f(x) { return x; }`. Notice that it compiles. Turn `strict` on again and read the error `TS7006`.

## Exercises

1. Add a `total(order: Order, prices: Record<string, number>): number` function to the project and print the result.
2. Write a `PriceTag` React component with the props `amount: number` and `currency?: string` and test a wrong prop.
3. Add a `POST /items` Express handler. Type the body with `Request<{}, {}, { name: string }>` and answer with the new `Item`.

## Quick check

- What does `outDir` do? Answer: It sets the folder where `tsc` writes the compiled JavaScript files.
- Why install `@types/express` as a dev dependency? Answer: Types are only used while you write and build code, and they disappear from the compiled program.
- How do you type the props of a React component? Answer: Write an interface or a type alias for the props and use it as the type of the function parameter.

## Recap

- `tsconfig.json` controls the compiler: `target`, `module`, `outDir`, `rootDir`, `include` and above all `strict`.
- `@types/...` packages add type information for libraries written in plain JavaScript.
- React props and Express request and response objects are typed with interfaces and generics.
- Use `tsx` to run during development, `tsc` to check and build, and `node dist/index.js` to run the result.
- Types vanish after compiling, so validate data that comes from outside.
