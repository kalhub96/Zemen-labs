---
title: Utility types and safer patterns
minutes: 40
---
TypeScript ships with ready-made tools that build new types from old ones, so you do not copy and edit the same shape again and again. In this lesson you will use the utility types `Partial`, `Required`, `Pick`, `Omit`, `Record`, `Readonly` and `ReturnType`, the operators `keyof` and `typeof`, and `as const`. You will also learn when to choose enums or unions, why to avoid type assertions, and how `unknown` is safer than `any`.

## Utility types for objects

A **utility type** is a generic type that TypeScript provides. You give it a type and it gives back a changed version. All examples below use this type:

```ts
interface MenuItem {
  id: number;
  name: string;
  price: number;
  available: boolean;
}
```

### Partial

`Partial<T>` makes every property optional. It is perfect for update functions, where the caller sends only the fields that changed.

```ts
function updateItem(item: MenuItem, changes: Partial<MenuItem>): MenuItem {
  return { ...item, ...changes };
}

const tea: MenuItem = { id: 2, name: "Tea", price: 15, available: true };
console.log(updateItem(tea, { price: 20 }));
```

```text
{ id: 2, name: 'Tea', price: 20, available: true }
```

`changes` may hold any of the four fields, or none. A wrong field still fails: `{ prise: 20 }` gives `error TS2353: Object literal may only specify known properties, and 'prise' does not exist in type 'Partial<MenuItem>'.`

### Required

`Required<T>` is the opposite. It makes every optional property required.

```ts
type Settings = { theme?: string; language?: string };
const full: Required<Settings> = { theme: "dark", language: "am" };
const half: Required<Settings> = { theme: "dark" };
```

```text
error TS2741: Property 'language' is missing in type '{ theme: string; }' but required in type 'Required<Settings>'.
```

### Pick and Omit

`Pick<T, Keys>` keeps only the listed properties. `Omit<T, Keys>` keeps everything except the listed ones.

```ts
type MenuPreview = Pick<MenuItem, "name" | "price">;
type NewItem = Omit<MenuItem, "id">;

const preview: MenuPreview = { name: "Tea", price: 15 };
const draft: NewItem = { name: "Cake", price: 60, available: true };
```

`MenuPreview` has two properties. `NewItem` has three, because a new item has no `id` yet. The database creates the id later. The keys are string literal types, so a misspelled key such as `"nam"` is an error.

### Readonly

`Readonly<T>` makes every property read only. You can read the values but not assign to them.

```ts
const fixed: Readonly<MenuItem> = { id: 1, name: "Coffee", price: 25, available: true };
fixed.price = 30;
```

```text
error TS2540: Cannot assign to 'price' because it is a read-only property.
```

> Note: `Readonly` is shallow and exists only at compile time. It does not freeze nested objects, and it adds no check when the program runs.

### Record

`Record<Keys, Value>` builds an object type with the given keys, all with the same value type.

```ts
type Day = "mon" | "tue" | "wed";
const opening: Record<Day, string> = {
  mon: "08:00",
  tue: "08:00",
  wed: "09:00",
};

const stock: Record<string, number> = { tea: 40, coffee: 25 };
stock.cake = 10;
```

When the keys are a union, every key is required: if `wed` is missing you get `error TS2741: Property 'wed' is missing`. With `string` as the key type, you may add any key, which suits dictionaries and counters.

## Reading types from values

### keyof

`keyof T` gives a union of the property names of `T`.

```ts
type ItemKey = keyof MenuItem;   // "id" | "name" | "price" | "available"

function show(item: MenuItem, key: ItemKey) {
  return item[key];
}
```

The type of `show(tea, "price")` is `string | number | boolean`. In the last lesson you saw how `K extends keyof T` makes the result type exact.

### typeof in a type position

In normal code `typeof x` gives a string such as `"number"`. In a type position, `typeof` takes the type of a value, so you do not write the type twice.

```ts
const defaultItem = { name: "Tea", price: 15 };
type DefaultItem = typeof defaultItem;   // { name: string; price: number }
```

### ReturnType

`ReturnType<F>` gives the return type of a function type. Combine it with `typeof` to name the result of a function.

```ts
function makeOrder(table: number) {
  return { table, items: [] as string[], paid: false };
}

type Order = ReturnType<typeof makeOrder>;
const o: Order = { table: 3, items: ["Tea"], paid: true };
```

`Order` is `{ table: number; items: string[]; paid: boolean }`. If you change `makeOrder`, `Order` updates by itself. Note that `ReturnType<makeOrder>` without `typeof` is an error, because `makeOrder` is a value, not a type.

## as const

Normally TypeScript widens values: `"mon"` in an object becomes `string`. `as const` tells it to keep the exact values and make them read only.

```ts
const roles = ["student", "teacher", "admin"] as const;
type Role = (typeof roles)[number];   // "student" | "teacher" | "admin"

const config = { port: 3000, mode: "dev" } as const;
config.port = 4000;
```

```text
error TS2540: Cannot assign to 'port' because it is a read-only property.
```

The type `(typeof roles)[number]` reads as "the type of any item of `roles`". The benefit is one list that serves both as real data (loop over it) and as a type. Add a role to the array and the type grows with it.

## Enums versus unions

An **enum** is a TypeScript feature that creates a named set of constants.

```ts
enum Status {
  Pending,
  Paid,
  Cancelled,
}

let s: Status = Status.Paid;
console.log(s);   // 1
```

A plain numeric enum numbers its members from 0, so `Status.Paid` is the number `1`. Enums create extra JavaScript code and do not exist in plain JavaScript. A union of string literals needs no extra code:

```ts
type OrderStatus = "pending" | "paid" | "cancelled";

let status: OrderStatus = "paid";
status = "done";
```

```text
error TS2322: Type '"done"' is not assignable to type 'OrderStatus'.
```

Prefer string literal unions in most projects. They print readably, work with JSON and add nothing to the output. You will still meet enums in older code and some libraries, so know how to read them.

## Type assertions

A **type assertion** tells the compiler "trust me, I know the type". It is written with `as`.

```ts
const input = document.getElementById("price") as HTMLInputElement;
console.log(input.value);
```

This is sometimes needed, for example when you know more than the compiler about the page. But an assertion does not check anything. If you are wrong, the code compiles and crashes at run time.

```ts
const data = JSON.parse('{"name":"Tea"}') as { name: string; price: number };
console.log(data.price.toFixed(2));
```

```text
TypeError: Cannot read properties of undefined (reading 'toFixed')
```

The compiler believed us, but `price` was never there. Avoid assertions when you can:

- Narrow with `typeof`, `in` or `===` instead.
- Fix the source of the wrong type, such as a missing annotation.
- Never write `as any` or `as unknown as T` to silence an error. The error was a warning about a real problem.

> Warning: The non-null mark `value!` is also an assertion. It says "this is not null". If it is null, your program crashes.

## unknown versus any

Both types accept every value. The difference is what you may do afterwards.

```ts
let a: any = "hello";
a.foo.bar();   // allowed, crashes when run

let u: unknown = "hello";
u.toUpperCase();
```

```text
error TS18046: 'u' is of type 'unknown'.
```

`any` switches the checker off for that value. `unknown` says "I do not know the type yet", so you must prove it before using it:

```ts
function describe(value: unknown): string {
  if (typeof value === "string") {
    return value.toUpperCase();
  }
  if (typeof value === "number") {
    return value.toFixed(1);
  }
  return "something else";
}

console.log(describe("tea"));   // TEA
console.log(describe(4));       // 4.0
```

Use `unknown` for data that comes from outside the program, such as JSON, user input and `catch` errors, and narrow it before use.

## Common mistakes

1. Using `Partial` where you need everything. Then missing fields reach your code: `error TS18048: 'item.price' is possibly 'undefined'.` Use `Partial` only for updates.
2. Writing `ReturnType<myFunction>`: `error TS2749: 'myFunction' refers to a value, but is being used as a type here.` Write `ReturnType<typeof myFunction>`.
3. Expecting `Readonly` to protect at run time. It does not. Use `Object.freeze` if you also need a runtime guard.
4. Using `as` to silence an error. The program compiles and then fails with a `TypeError`. Narrow or fix the type instead.

## Try it

Create `utility.ts` on your machine:

```ts
interface Student {
  id: number;
  name: string;
  mark: number;
}

function updateStudent(s: Student, changes: Partial<Omit<Student, "id">>): Student {
  return { ...s, ...changes };
}

const abel: Student = { id: 1, name: "Abel", mark: 60 };
console.log(updateStudent(abel, { mark: 75 }));
```

Run `npx tsx utility.ts`. Expected output:

```text
{ id: 1, name: 'Abel', mark: 75 }
```

Pass `{ id: 5 }` as the changes and read the error.

## Exercises

1. Create `type PublicStudent` from `Student` that has no `mark`, using `Omit`.
2. Make a `Record<"mon" | "tue" | "wed", string[]>` for the club events of three days.
3. Write `function parse(text: string): unknown` that returns `JSON.parse(text)`, then narrow the result so you can print `name` only when it is a string.

## Quick check

- What is the difference between `Pick` and `Omit`? Answer: `Pick` keeps only the listed keys, `Omit` removes the listed keys and keeps the rest.
- Why is a type assertion risky? Answer: It makes the compiler trust you without checking, so a wrong guess crashes at run time.
- What can you do with a value of type `unknown`? Answer: Nothing until you narrow it, for example with `typeof`, while `any` allows everything unchecked.

## Recap

- `Partial`, `Required`, `Readonly`, `Pick` and `Omit` reshape an object type without copying it.
- `Record<K, V>` describes an object whose keys come from `K` and whose values all have type `V`.
- `keyof`, `typeof` and `ReturnType<typeof f>` read types from existing types and values.
- `as const` keeps exact literal values, so one array can supply both data and a union type.
- Prefer string unions to enums, narrowing to assertions, and `unknown` to `any`.
