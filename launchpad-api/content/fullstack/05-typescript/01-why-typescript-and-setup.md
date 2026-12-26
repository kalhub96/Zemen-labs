---
title: Why TypeScript and first setup
minutes: 30
---
TypeScript is JavaScript with a type system added on top. You write types that describe your data, and a tool called the compiler checks your code before it runs. After this lesson you will have TypeScript installed, you will compile and run your first file, and you will know how to read a compiler error.

## The problem TypeScript solves

JavaScript does not check what kind of value you pass around. This code is valid JavaScript, and it fails only when it runs:

```js
function totalPrice(price, quantity) {
  return price * quantity;
}

console.log(totalPrice(25, 4));      // 100
console.log(totalPrice("25 birr", 4)); // NaN
```

The second call gives `NaN` (not a number). Nothing warns you. In a small file you notice it quickly. In a project with hundreds of files, the bug may reach a real user.

TypeScript moves this kind of mistake from run time to writing time. Your editor underlines the mistake in red while you type, and the compiler refuses to accept it.

A **type** is a label that says what kind of value something is: text, number, true or false, a list, an object with certain fields. A **type system** is the set of rules that check those labels.

Here is the same function in TypeScript:

```ts
function totalPrice(price: number, quantity: number): number {
  return price * quantity;
}

console.log(totalPrice(25, 4));
console.log(totalPrice("25 birr", 4));
```

The words after the colons are type annotations. `price: number` means the parameter must be a number. The final `: number` says the function returns a number. The second call is now an error before the program ever starts.

> Note: TypeScript is a superset of JavaScript. Every valid JavaScript file is also valid TypeScript. You can learn it one small step at a time.

### What TypeScript gives you

- Early errors: typos and wrong values are found while you write.
- Better editor help: autocomplete, hints and safe renaming across files.
- Living documentation: a function signature tells the next person what to pass in.
- Safer changes: if you change a type, the compiler lists every place that breaks.

### What TypeScript does not do

Browsers and Node.js do not understand TypeScript. Types exist only while you write. A tool turns your `.ts` file into a normal `.js` file and removes all the types. This is called **compiling** (or transpiling). TypeScript also does not check data that arrives at run time, such as a form or an API response. You will learn how to handle that later.

> Warning: Types are removed before the program runs. A type cannot stop a wrong value from arriving from outside, such as user input.

## Install Node.js and TypeScript

TypeScript runs on Node.js, so install Node first. Go to nodejs.org and download the LTS version (Node 22 or newer). Then open a terminal and check:

```bash
node --version
npm --version
```

```text
v22.12.0
10.9.0
```

Your numbers may differ. Any version starting with v22 or higher is fine.

Now make a project folder. `npm init -y` creates a `package.json` file, which records your project and its tools. Then install TypeScript as a development tool:

```bash
mkdir ts-practice
cd ts-practice
npm init -y
npm install --save-dev typescript
npx tsc --version
```

```text
Version 5.7.2
```

Line by line:

1. `mkdir` makes the folder and `cd` enters it.
2. `npm init -y` writes a default `package.json`.
3. `npm install --save-dev typescript` downloads the TypeScript package into `node_modules` and lists it under `devDependencies`.
4. `npx tsc --version` runs the local TypeScript compiler, called `tsc`, and prints its version.

`npx` runs a tool that is installed inside your project. You may also see a global install with `npm install -g typescript`. A local install is better, because every teammate then uses the same version.

> Tip: If `npx tsc` says it is not found, check that you ran the install command inside the project folder.

## Your first TypeScript file

Create a file named `hello.ts`. The extension `.ts` tells tools that it is TypeScript.

```ts
const student: string = "Selam";
const year: number = 2;

console.log(`Hello ${student}, you are in year ${year}`);
```

Compile it:

```bash
npx tsc --target es2022 hello.ts
```

`tsc` reads `hello.ts` and writes a new file `hello.js` next to it. If there are no errors, it prints nothing. The `--target es2022` option asks for modern JavaScript. Without it, `tsc` may write old style code with `var`. Open `hello.js`:

```js
const student = "Selam";
const year = 2;
console.log(`Hello ${student}, you are in year ${year}`);
```

The types are gone. The rest is plain JavaScript. Now run it with Node:

```bash
node hello.js
```

```text
Hello Selam, you are in year 2
```

So the normal flow is: write `.ts`, compile with `tsc`, run the `.js` with `node`.

> Note: When you give `tsc` a file name, it ignores any `tsconfig.json`. Lesson 8 explains the config file for real projects.

## Run TypeScript in one step

Compiling and running in two steps is slow while learning. Two tools run a `.ts` file directly.

### tsx

`tsx` runs TypeScript files quickly. It does not need setup.

```bash
npm install --save-dev tsx
npx tsx hello.ts
```

```text
Hello Selam, you are in year 2
```

### ts-node

`ts-node` is an older tool that does the same job. Install it with `npm install --save-dev ts-node` and run `npx ts-node hello.ts`.

> Warning: `tsx` runs your code but does not report type errors. Use `npx tsc --noEmit` to check types. `--noEmit` means check only and write no files.

Recent Node 22 versions (22.18 and later) can also run simple `.ts` files with `node hello.ts`. It also skips type checking. In this course use `tsx` to run and `tsc` to check.

### Useful commands

- `npx tsc --target es2022 hello.ts` compiles one file to JavaScript.
- `npx tsc --noEmit hello.ts` checks one file and writes nothing.
- `npx tsc --watch hello.ts` recompiles every time you save.
- `npx tsx hello.ts` runs the file directly.

## Reading a compiler error

Change `hello.ts` so it has a mistake:

```ts
const year: number = "two";
console.log(year);
```

Run `npx tsc --noEmit hello.ts`:

```text
hello.ts:1:7 - error TS2322: Type 'string' is not assignable to type 'number'.

1 const year: number = "two";
        ~~~~

Found 1 error in hello.ts:1
```

Read it in parts:

- `hello.ts:1:7` is the file, line 1, column 7. Your editor jumps here when you click it.
- `error TS2322` is the error code. You can search it on the web.
- The message says a string was given where a number is expected.
- The `~~~~` marks the exact word that is wrong.

The pattern is always the same: where, what was expected, and what was found. Read the last line of the message first. Most errors are fixed by making the value match the type, or by correcting the type.

> Tip: Install VS Code. It has TypeScript built in and shows these errors as red underlines. Hover over the underline to read the message.

Here is another common error:

```ts
function greet(name: string) {
  return "Hello " + name;
}
greet();
```

```text
error TS2554: Expected 1 arguments, but got 0.
```

TypeScript counted the arguments for you.

## Common mistakes

1. Running the `.ts` file with `node` on an old version: `SyntaxError: Unexpected token ':'`. Old Node cannot read types. Use `npx tsx hello.ts` or compile first.
2. Two files declare the same name: `error TS2451: Cannot redeclare block-scoped variable 'student'`. Files without `import` or `export` share one global scope. Add `export {}` at the end of each practice file to make it a module.
3. Editing `hello.js` by mistake. The `.js` file is generated, and the next compile overwrites it. Always edit the `.ts` file.
4. Thinking the program is safe because it compiled. Types only cover what you wrote. Data from outside is unchecked.

## Try it

Do this on your own machine.

1. Create a folder `ts-practice` and install `typescript` and `tsx` as shown above.
2. Create `price.ts` with this code:

```ts
function totalPrice(price: number, quantity: number): number {
  return price * quantity;
}

console.log(totalPrice(25, 4));
```

3. Run `npx tsx price.ts`. Expected output: `100`.
4. Change the call to `totalPrice("25 birr", 4)`. Run `npx tsc --noEmit price.ts`. Expected error: `error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.`
5. Run `npx tsx price.ts` again. It prints `NaN`, which shows that `tsx` does not check types.
6. Fix the call and run `npx tsc --target es2022 price.ts`. Check that `price.js` appeared and has no types.

## Exercises

1. Compile `hello.ts` with `tsc` and run the generated file with `node`. Write down the two commands.
2. Make a variable `const city: string = 42;` and read the compiler error. Which line and column does it report?
3. Write a function `fullName(first: string, last: string): string` that joins two names with a space. Call it with only one argument and read the error code.

## Quick check

- What does the TypeScript compiler do to the types when it creates the `.js` file? Answer: It removes them. The output is plain JavaScript.
- Which command checks types without writing any file? Answer: `npx tsc --noEmit`
- Does `tsx` report type errors? Answer: No. It only runs the code. Use `tsc` to check types.

## Recap

- TypeScript is JavaScript plus types, checked by the compiler before the code runs.
- Types are removed at compile time, so they do not exist at run time.
- Install it per project with `npm install --save-dev typescript` and run it with `npx tsc`.
- `tsx` runs `.ts` files directly, and `tsc --noEmit` checks types only.
- A compiler error shows the file, line, column, error code and a message about expected and found types.
