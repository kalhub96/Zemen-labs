---
title: Basic types and inference
minutes: 30
---
Every value in TypeScript has a type, and the compiler uses it to catch mistakes. In this lesson you will learn the basic types, how TypeScript works out types by itself (inference), how to write annotations, and how to handle arrays, tuples, `null` and the dangerous type `any`.

> Note: The examples in this course assume strict mode. When you check a single file, use `npx tsc --noEmit --strict file.ts`. Lesson 8 shows how to turn on strict mode for a whole project.

## The primitive types

A **primitive** is a simple value that is not an object. TypeScript has a type for each one. The names are written in lowercase.

```ts
const studentName: string = "Hanna";
const age: number = 19;
const isEnrolled: boolean = true;

console.log(studentName, age, isEnrolled);
```

```text
Hanna 19 true
```

- `string` is text, with single, double or backtick quotes.
- `number` is every number: whole numbers, decimals, `NaN` and `Infinity`. There is no separate `int` type.
- `boolean` is `true` or `false`.
- `bigint` is for very large whole numbers such as `9007199254740993n`.
- `symbol` is a unique identifier. You will rarely need it.

The syntax is `name: Type`. The colon part is called a **type annotation**. If you give a value of the wrong type, the compiler stops you:

```ts
let score: number = 80;
score = "eighty";
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

> Warning: Write `string`, not `String`. The capital letters are wrapper objects from JavaScript and are almost never what you want.

## Type inference

You do not need to annotate everything. When you give a variable a value at the start, TypeScript **infers** (works out) the type from that value.

```ts
let city = "Addis Ababa";
let population = 5_000_000;
let isCapital = true;

city = 42;
```

```text
error TS2322: Type 'number' is not assignable to type 'string'.
```

Here `city` was never annotated. TypeScript saw a string and fixed the type as `string`. Hover over any variable in VS Code to see the inferred type.

### let and const are different

```ts
let direction = "north";   // type: string
const planet = "Earth";    // type: "Earth"
```

A `let` variable can change, so its type is the general `string`. A `const` variable can never change, so TypeScript gives it the exact value as its type. `"Earth"` is called a **literal type**. You will use literal types a lot in lesson 5.

### When to write annotations

- Write annotations on function parameters. TypeScript cannot guess them.
- Let inference work for variables that start with a value.
- Annotate a variable when it starts empty or when you want a wider type.

```ts
let finalMark: number;   // no value yet, so annotate it
finalMark = 91;
```

> Tip: Too many annotations make code noisy. If the editor already shows the right type on hover, you can leave the annotation out.

## null and undefined

`undefined` means a value was never set. `null` means "no value, on purpose". In strict mode they are separate types, and you cannot put them into a `string` or `number` by accident.

```ts
let nickname: string = "Abi";
nickname = null;
```

```text
error TS2322: Type 'null' is not assignable to type 'string'.
```

If a value may be missing, say so with `|` (read it as "or"). This is called a **union type**, and lesson 5 covers it fully.

```ts
let nickname: string | null = null;
nickname = "Abi";
```

Many built in functions can return `undefined`. TypeScript knows this and forces you to check:

```ts
const names = ["Abel", "Bethel", "Caleb"];
const found = names.find((n) => n.startsWith("B"));

console.log(found.toUpperCase());
```

```text
error TS18048: 'found' is possibly 'undefined'.
```

`find` returns `undefined` when nothing matches. The fix is to check first:

```ts
if (found !== undefined) {
  console.log(found.toUpperCase()); // BETHEL
}
```

Inside the `if`, TypeScript knows `found` is a string. This is called **narrowing**.

> Note: This single feature removes the famous JavaScript crash `Cannot read properties of undefined`.

## Arrays

An array type is the item type followed by `[]`.

```ts
const marks: number[] = [78, 92, 65];
const names: string[] = ["Selam", "Dawit"];

marks.push(88);
marks.push("A");
```

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

You can also write `Array<number>`. It means the same. Most people prefer `number[]`.

Methods keep their types. TypeScript knows what `map` and `filter` return:

```ts
const doubled = marks.map((m) => m * 2);   // number[]
const labels = marks.map((m) => `Mark ${m}`); // string[]
const high = marks.filter((m) => m > 80);  // number[]
```

You never annotate the `m` parameter here. TypeScript sees that `marks` holds numbers, so `m` must be a number.

### Empty arrays need a type

```ts
const tasks = [];
tasks.push("read chapter 3");
const done: string[] = [];
```

An empty array literal has no items to learn from. TypeScript lets the type grow as you push, but this breaks easily, for example inside a function: `error TS7034: Variable 'tasks' implicitly has type 'any[]' in some locations where its type cannot be determined.` The safe habit is to annotate an empty array, as `done` does.

### Arrays of mixed items

If you need mixed items, use a union: `(string | number)[]`. The brackets matter. `string | number[]` means "a string, or an array of numbers".

## Tuples

A **tuple** is an array with a fixed length where each position has its own type.

```ts
const student: [string, number] = ["Hanna", 19];

console.log(student[0]); // Hanna
console.log(student[1]); // 19

student[1] = "nineteen";
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

Position 0 must be a string and position 1 must be a number. Tuples suit small, fixed pairs, such as a name and a mark. You can destructure them like normal arrays:

```ts
const [who, years] = student;
```

Tuples can have labels to explain each position, and optional items:

```ts
type Point = [x: number, y: number, label?: string];
const p: Point = [10, 20];
```

> Tip: If a tuple has more than three items, use an object instead. Names are easier to read than positions.

## any and unknown

Sometimes you do not know the type of a value. TypeScript has two types for this. They behave very differently.

### any turns the checks off

```ts
let data: any = "hello";
data = 42;
data.toUpperCase();     // no error, crashes at run time
data.foo.bar.baz;       // no error either
```

```text
TypeError: data.toUpperCase is not a function
```

`any` means "trust me, skip the checks". The compiler allows everything, so you get the same bugs as plain JavaScript. A single `any` can spread through your code.

### unknown is the safe choice

`unknown` also accepts any value. But before you use it, you must prove what it is.

```ts
let input: unknown = "hello";

input.toUpperCase();
```

```text
error TS18046: 'input' is of type 'unknown'.
```

Check the type first using `typeof`:

```ts
if (typeof input === "string") {
  console.log(input.toUpperCase()); // HELLO
}
```

Use `unknown` for data you do not control: parsed JSON, user input, `catch` errors.

```ts
const parsed: unknown = JSON.parse('{"name":"Hanna"}');
```

> Warning: `JSON.parse` returns `any`. Assigning the result to `unknown` first forces you to check it before use.

## Common mistakes

1. Using `any` to silence an error. The error disappears but so does the protection. Try `unknown`, a union or a real type.
2. Writing `String` or `Number`. Use `string` and `number`.
3. Forgetting that `find` may return `undefined`: `error TS18048: 'found' is possibly 'undefined'.` Check with `if` before use.
4. Testing strict errors without strict mode. Without `--strict`, null checks are off and you will not see the errors in this lesson.

## Try it

On your machine, create `types.ts`:

```ts
const prices: number[] = [25, 40, 15];
const firstBig = prices.find((p) => p > 30);

console.log(firstBig.toFixed(2));
```

1. Run `npx tsc --noEmit --strict types.ts`. Expected error: `error TS18048: 'firstBig' is possibly 'undefined'.`
2. Wrap the `console.log` in `if (firstBig !== undefined) { ... }`.
3. Run `npx tsx types.ts`. Expected output: `40.00`.
4. Add `prices.push("free");` and read the error `TS2345`. Then remove the line.

## Exercises

1. Declare a `string`, a `number` and a `boolean` variable for a cafe item: name, price, available. Try to assign the wrong type to each.
2. Create an array `scores` of numbers and compute the average with `reduce`. Check what type TypeScript infers by hovering.
3. Make a tuple type for `[itemName, price]`. Create an array of three such tuples and print each one with a `for...of` loop.

## Quick check

- Why is `const x = "a"` typed as `"a"` while `let y = "a"` is typed as `string`? Answer: A `const` cannot change, so its type is the exact value. A `let` can change to any string.
- What is the difference between `any` and `unknown`? Answer: `any` skips all checks. `unknown` accepts any value but you must check its type before using it.
- How do you write the type of an array of numbers? Answer: `number[]` or `Array<number>`.

## Recap

- The basic types are `string`, `number`, `boolean`, `null`, `undefined`, `bigint` and `symbol`.
- TypeScript infers types from starting values, so you annotate mainly parameters and empty variables.
- In strict mode, `null` and `undefined` are separate types, and you must check for them.
- Arrays use `Type[]`, and tuples use `[Type1, Type2]` for fixed positions.
- Prefer `unknown` over `any`, and narrow it with `typeof` before use.
