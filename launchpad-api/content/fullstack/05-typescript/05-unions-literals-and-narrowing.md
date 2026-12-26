---
title: Unions, literal types and narrowing
minutes: 35
---
Real data is often one of several things: an id that is a number or a string, an order that is pending, paid or cancelled, a result that is a success or an error. Union types describe these cases, and narrowing lets you handle each case safely. This is the most useful idea in TypeScript, so take your time with it.

## Union types

A **union type** says a value can be one of several types. Write the types with `|`, read as "or".

```ts
let id: string | number;

id = 101;
id = "UGR-101";
id = true;
```

```text
error TS2322: Type 'boolean' is not assignable to type 'string | number'.
```

A union is useful for parameters too:

```ts
function show(id: string | number): string {
  return `Student id: ${id}`;
}

console.log(show(5));        // Student id: 5
console.log(show("A-77"));   // Student id: A-77
```

But there is a catch. Inside the function, TypeScript only allows what is safe for every member of the union:

```ts
function shout(id: string | number): string {
  return id.toUpperCase();
}
```

```text
error TS2339: Property 'toUpperCase' does not exist on type 'string | number'.
```

A number has no `toUpperCase`, so the call could crash. TypeScript stops you. The solution is narrowing.

## Narrowing

**Narrowing** means checking a value so that TypeScript can work out a more exact type inside a block. The compiler follows your `if` statements. Each kind of check is called a **type guard**.

### typeof

`typeof` works for `string`, `number`, `boolean`, `bigint`, `symbol`, `undefined`, `function` and `object`.

```ts
function shout(id: string | number): string {
  if (typeof id === "string") {
    return id.toUpperCase();   // id is string here
  }
  return id.toFixed(0);        // id is number here
}

console.log(shout("ab"));   // AB
console.log(shout(7));      // 7
```

Inside the `if`, `id` is a `string`. After the `if` returns, only `number` is left, so TypeScript knows `id` is a `number` below. Hover over `id` in each place to see it change.

### Equality

Comparing with `===` or `!==` narrows too. It is the usual way to remove `null` and `undefined`.

```ts
function nameLength(name: string | null): number {
  if (name === null) {
    return 0;
  }
  return name.length;   // name is string
}
```

### Truthiness

A plain `if (value)` removes `null`, `undefined`, `""`, `0` and `false`.

```ts
function greet(name?: string): string {
  if (name) {
    return `Hello ${name}`;
  }
  return "Hello stranger";
}
```

> Warning: Truthiness also removes `0` and the empty string. If `0` is a valid value, check with `value !== undefined` instead.

### in

The `in` operator checks whether an object has a property. It narrows between object types.

```ts
interface Bird { fly(): void }
interface Fish { swim(): void }

function move(animal: Bird | Fish): void {
  if ("fly" in animal) {
    animal.fly();
  } else {
    animal.swim();
  }
}
```

### instanceof

`instanceof` narrows to a class. It is common with errors:

```ts
try {
  JSON.parse("{bad");
} catch (err) {
  if (err instanceof Error) {
    console.log(err.message);
  }
}
```

In strict mode, `err` in a `catch` block has the type `unknown`, so you must narrow it before use.

### Arrays and Array.isArray

```ts
function count(x: string | string[]): number {
  return Array.isArray(x) ? x.length : 1;
}
```

## Literal types

A **literal type** is a type that holds exactly one value. Combine literals with `|` to build a small set of allowed values.

```ts
type Status = "pending" | "paid" | "cancelled";

let order: Status = "pending";
order = "paid";
order = "done";
```

```text
error TS2322: Type '"done"' is not assignable to type 'Status'.
```

This works like a list of allowed words. It catches typos such as `"cancled"` and gives you autocomplete. Numbers and booleans can be literal types as well: `type Level = 1 | 2 | 3`.

```ts
function setSize(size: "small" | "medium" | "large"): void {
  console.log(`Size set to ${size}`);
}

setSize("medium");
setSize("huge");
```

```text
error TS2345: Argument of type '"huge"' is not assignable to parameter of type '"small" | "medium" | "large"'.
```

> Tip: Literal unions are the best way to model a fixed set of choices. They also give you autocomplete in the editor.

## Discriminated unions

Often each case has its own data. A payment by card has a card number. A payment in cash has an amount handed over. A **discriminated union** gives every case a shared property, called the **tag** or discriminant, with a different literal value.

```ts
type Circle = { kind: "circle"; radius: number };
type Rectangle = { kind: "rectangle"; width: number; height: number };
type Shape = Circle | Rectangle;

function area(shape: Shape): number {
  if (shape.kind === "circle") {
    return Math.PI * shape.radius ** 2;
  }
  return shape.width * shape.height;
}

console.log(area({ kind: "circle", radius: 2 }).toFixed(2));
console.log(area({ kind: "rectangle", width: 3, height: 4 }));
```

```text
12.57
12
```

Line by line: both types have `kind`. When the code checks `shape.kind === "circle"`, TypeScript knows the shape is a `Circle` and allows `shape.radius`. After the `if`, only `Rectangle` is left, so `width` and `height` are safe.

A `switch` is often clearer:

```ts
function describe(shape: Shape): string {
  switch (shape.kind) {
    case "circle":
      return `Circle of radius ${shape.radius}`;
    case "rectangle":
      return `Rectangle ${shape.width} by ${shape.height}`;
  }
}
```

### Exhaustive checks with never

What happens when you add a new case later? You want the compiler to remind you of every place to update. Use `never` in the `default` branch.

```ts
type Status = "pending" | "paid" | "cancelled";

function label(status: Status): string {
  switch (status) {
    case "pending":
      return "Waiting";
    case "paid":
      return "Done";
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}
```

```text
error TS2322: Type '"cancelled"' is not assignable to type 'never'.
```

The error is useful. It says you forgot `"cancelled"`. Add `case "cancelled": return "Stopped";` and the error goes away. If every case is handled, `status` really is `never` in the default branch.

### A result type

A very common pattern models success and failure:

```ts
type Result =
  | { ok: true; value: number }
  | { ok: false; error: string };

function divide(a: number, b: number): Result {
  if (b === 0) return { ok: false, error: "Cannot divide by zero" };
  return { ok: true, value: a / b };
}

const r = divide(10, 2);
if (r.ok) console.log(r.value);
else console.log(r.error);
```

```text
5
```

> Note: The tag does not have to be called `kind`. Names such as `type`, `status` and `ok` are common.

## Common mistakes

1. Using a member that not all union types have: `error TS2339: Property 'toUpperCase' does not exist on type 'string | number'.` Narrow first with `typeof`.
2. Using truthiness when `0` or `""` is valid. A mark of `0` would be treated as missing. Compare with `undefined` or `null` instead.
3. Writing `string | number[]` when you mean `(string | number)[]`. The first is a string or an array of numbers.
4. Forgetting a case in a `switch`: no error without an exhaustive check. Add the `never` check.

## Try it

On your machine, create `shapes.ts` with the `Shape` type and `area` function from this lesson.

1. Run `npx tsx shapes.ts` with calls for both shapes. Expected output: `12.57` and `12`.
2. Add a third type: `type Triangle = { kind: "triangle"; base: number; height: number };` and add it to `Shape`.
3. Run `npx tsc --noEmit --strict shapes.ts`. Expected error: `error TS2339: Property 'width' does not exist on type 'Triangle'.` The compiler shows where your code is now wrong.
4. Add a branch for `"triangle"` that returns `0.5 * shape.base * shape.height`. Run again. The error is gone.

## Exercises

1. Write `function double(x: number | string)` that returns `x * 2` for numbers and `x + x` for strings.
2. Create `type Role = "student" | "teacher" | "admin"` and a function `canEdit(role: Role): boolean`. Try calling it with `"guest"`.
3. Model a payment as a discriminated union with `method: "card"` (has `cardNumber`) and `method: "cash"` (has `amount`). Write `describePayment` using `switch` with an exhaustive `never` check.

## Quick check

- What does the `|` symbol mean in a type? Answer: "or". A value may have any one of the listed types.
- What is narrowing? Answer: Checking a value, for example with `typeof` or `===`, so TypeScript knows a more exact type inside a block.
- What makes a union discriminated? Answer: Every member has the same property with a different literal value, such as `kind: "circle"`.

## Recap

- A union `A | B` allows only operations that are safe for both types until you narrow it.
- Narrow with `typeof`, `===`, truthiness, `in`, `instanceof` and `Array.isArray`.
- Literal types and unions of literals model a fixed set of allowed values.
- Discriminated unions give each case a tag so the compiler knows its fields.
- A `never` check in `default` makes the compiler warn you about unhandled cases.
