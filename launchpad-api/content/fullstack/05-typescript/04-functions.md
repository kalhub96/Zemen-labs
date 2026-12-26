---
title: Functions
minutes: 35
---
Functions are where most bugs start, because wrong arguments and wrong return values are easy to miss. In this lesson you will type parameters and return values, write optional, default and rest parameters, describe functions as types, understand `void` and `never`, and meet overloads.

## Parameter and return types

Annotate each parameter, and add the return type after the closing parenthesis.

```ts
function addTax(price: number, rate: number): number {
  return price + price * rate;
}

console.log(addTax(100, 0.15));
```

```text
115
```

`price: number` and `rate: number` are parameter types. The `: number` after `)` is the return type. TypeScript then checks both sides: what comes in, and what goes out.

```ts
addTax("100", 0.15);
```

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

```ts
addTax(100);
```

```text
error TS2554: Expected 2 arguments, but got 1.
```

```ts
function label(price: number): string {
  return price;
}
```

```text
error TS2322: Type 'number' is not assignable to type 'string'.
```

Arrow functions use the same syntax:

```ts
const double = (n: number): number => n * 2;
const greet = (name: string) => `Hello ${name}`;
```

### The return type can be inferred

TypeScript can work out the return type from the body. The type of `greet` above is `(name: string) => string` without you writing it. Many teams still write return types on exported functions, because it documents the function and catches mistakes inside the body.

### Parameters without types

```ts
function square(n) {
  return n * n;
}
```

```text
error TS7006: Parameter 'n' implicitly has an 'any' type.
```

In strict mode, a parameter with no type is an error. TypeScript will not guess for you. There is one exception: a callback passed to a typed function gets its parameter types from context, as with `marks.map((m) => m * 2)`.

### Missing return

```ts
function grade(mark: number): string {
  if (mark >= 50) {
    return "pass";
  }
}
```

```text
error TS2366: Function lacks ending return statement and return type does not include 'undefined'.
```

Not every path returns a string. Add `return "fail";` at the end.

## Optional and default parameters

### Optional parameters

Add `?` to let the caller leave a parameter out. Inside the function its type is the original type or `undefined`.

```ts
function greet(name: string, title?: string): string {
  if (title) {
    return `Hello ${title} ${name}`;
  }
  return `Hello ${name}`;
}

console.log(greet("Alemu"));
console.log(greet("Alemu", "Dr."));
```

```text
Hello Alemu
Hello Dr. Alemu
```

Optional parameters must come after the required ones:

```ts
function bad(title?: string, name: string) {}
```

```text
error TS1016: A required parameter cannot follow an optional parameter.
```

### Default parameters

A **default parameter** has a value that is used when the caller gives nothing. TypeScript infers the type from the default.

```ts
function price(amount: number, currency = "ETB"): string {
  return `${amount} ${currency}`;
}

console.log(price(50));          // 50 ETB
console.log(price(50, "USD"));   // 50 USD
```

`currency` is a `string` because its default is a string. The caller may leave it out. You do not need `?` when you give a default.

## Rest parameters

A **rest parameter** collects any number of extra arguments into an array. It is written with `...` and must be last. Its type is an array type.

```ts
function sum(...numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0);
}

console.log(sum(1, 2, 3));      // 6
console.log(sum());             // 0
console.log(sum(5, "6"));
```

```text
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

You can mix normal and rest parameters: `function log(level: string, ...messages: string[])`.

> Tip: The opposite action is the spread operator: `sum(...marks)` passes the items of an array as separate arguments.

## Function types

Functions are values, so they have types. A function type lists the parameters and the return type with an arrow.

```ts
let operation: (a: number, b: number) => number;

operation = (a, b) => a + b;
console.log(operation(2, 3));   // 5

operation = (a, b) => `${a}${b}`;
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

Notice that `(a, b) => a + b` needs no annotations. TypeScript copies the types from `operation`. The parameter names in a function type (`a`, `b`) are only labels, and they do not have to match.

A type alias makes the type reusable. This is the usual way to type callbacks:

```ts
type Predicate = (mark: number) => boolean;

function countMatching(marks: number[], test: Predicate): number {
  return marks.filter(test).length;
}

const passed = countMatching([40, 55, 70], (m) => m >= 50);
console.log(passed);
```

```text
2
```

Line by line: `Predicate` is a function that takes a number and returns a boolean. `countMatching` accepts any such function as `test`. The arrow `(m) => m >= 50` fits the type, so `m` is known to be a number.

### Async functions

An `async` function always returns a **Promise**. The return type is `Promise<T>`, where `T` is the value it finally gives.

```ts
async function loadMark(id: number): Promise<number> {
  return 80;
}
```

You will use this form with real APIs in lesson 8.

## void and never

### void

`void` is the return type of a function that gives back no useful value.

```ts
function logMark(mark: number): void {
  console.log(`Mark: ${mark}`);
}
```

Do not use the result of a `void` function. It is `undefined`.

### never

`never` is the return type of a function that never finishes normally. It either throws an error or runs forever.

```ts
function fail(message: string): never {
  throw new Error(message);
}
```

`never` also appears in exhaustive checks in lesson 5. For now, remember that `void` means "returns nothing", and `never` means "does not return at all".

## Overloads

Sometimes one function accepts different kinds of input and returns a type that depends on the input. **Overload signatures** describe each allowed call. After them comes one real implementation.

```ts
function toList(value: string): string[];
function toList(value: string[]): string[];
function toList(value: string | string[]): string[] {
  return typeof value === "string" ? value.split(",") : value;
}

console.log(toList("a,b,c"));       // [ 'a', 'b', 'c' ]
console.log(toList(["x", "y"]));    // [ 'x', 'y' ]
console.log(toList(42));
```

```text
error TS2769: No overload matches this call.
```

Callers see only the first two lines. The third line, the implementation signature, is hidden from them. Overloads are an advanced tool. In most cases a union type `string | string[]` is simpler, so use overloads only when the return type must change with the input.

## Common mistakes

1. Calling with the wrong number of arguments: `error TS2554: Expected 2 arguments, but got 1.` Pass all required arguments, or make the parameter optional.
2. Forgetting a return on one path: `error TS2366: Function lacks ending return statement`. Return a value on every path.
3. Leaving a parameter untyped: `error TS7006: Parameter 'n' implicitly has an 'any' type.` Add the type.
4. Putting an optional parameter before a required one: `error TS1016`. Reorder them.

## Try it

Create `fn.ts` on your machine:

```ts
type Item = { name: string; price: number };

function total(items: Item[], discount = 0): number {
  const sum = items.reduce((acc, i) => acc + i.price, 0);
  return sum - sum * discount;
}

const order: Item[] = [
  { name: "Coffee", price: 25 },
  { name: "Cake", price: 60 },
];

console.log(total(order));
console.log(total(order, 0.1));
```

1. Run `npx tsx fn.ts`. Expected output:

```text
85
76.5
```

2. Change `discount = 0` to `discount?: number` and run `npx tsc --noEmit --strict fn.ts`. Expected error: `error TS18048: 'discount' is possibly 'undefined'.` Then restore the default.
3. Call `total(order, "10%")` and read the error code `TS2345`.

## Exercises

1. Write `function isPass(mark: number): boolean` that returns true for 50 or more. Test it with a string argument.
2. Write `function average(...marks: number[]): number`. What should it do when no marks are given? Handle that case.
3. Define `type Formatter = (value: number) => string`. Write two formatters, one for birr and one for percent, and a function `show(values: number[], f: Formatter): string[]`.

## Quick check

- Where do you write the return type of a function? Answer: After the parameter list, following a colon: `function f(a: number): string`.
- What is the difference between `void` and `never`? Answer: `void` returns with no useful value. `never` never returns, for example because it always throws.
- Can a rest parameter appear before other parameters? Answer: No. It must be the last parameter.

## Recap

- Annotate parameters, and consider annotating return types, so mistakes are caught on both sides.
- `?` makes a parameter optional and a default value gives it a type and a fallback.
- Rest parameters collect extra arguments into a typed array.
- Function types such as `(a: number) => string` describe callbacks and can be named with `type`.
- `void` means no useful return value, `never` means it never returns, and overloads describe calls with different shapes.
