---
title: Generics
minutes: 35
---
A generic is a function or type that works with many types while keeping each one safe. Without generics you must either repeat code for every type or give up and use `any`. In this lesson you will write generic functions, generic types and interfaces, limit them with constraints, give type parameters defaults, and meet generic classes.

## The problem generics solve

Look at a function that returns the first item of a list of numbers.

```ts
function firstNumber(items: number[]): number | undefined {
  return items[0];
}
```

It works only for numbers. For a list of names you would write `firstString`, then `firstStudent`, and so on. The logic is identical each time. One shortcut is `any`:

```ts
function firstAny(items: any[]): any {
  return items[0];
}

const name = firstAny(["Abel", "Sara"]);
name.toFixed(2);   // no error, but it crashes when you run it
```

```text
TypeError: name.toFixed is not a function
```

With `any`, TypeScript stops checking, so the bug is back. We want one function that remembers the type that went in and gives the same type back. That is what a generic does.

## Generic functions

A **type parameter** is a placeholder for a type. It is written inside angle brackets after the function name. By habit it is called `T`, short for "type".

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const mark = first([70, 85, 90]);
const student = first(["Abel", "Sara"]);

console.log(mark);      // 70
console.log(student);   // Abel
```

```text
70
Abel
```

Line by line:

- `<T>` declares the placeholder.
- `items: T[]` means an array whose items all have type `T`.
- `T | undefined` is the return type: an item of that same type, or `undefined` for an empty list.
- When you call `first([70, 85, 90])`, TypeScript sees an array of numbers, so `T` becomes `number`. The result type is `number | undefined`.
- For the names, `T` becomes `string`.

The call `first(["Abel", "Sara"])` is correct, and now mistakes are caught:

```ts
const name = first(["Abel", "Sara"]);
name.toFixed(2);
```

```text
error TS18048: 'name' is possibly 'undefined'.
```

You get one real error and no hidden crash. After you check for `undefined`, `name` is a `string`, and `toFixed` is rejected because strings do not have it.

### Inference and explicit types

TypeScript normally infers `T` from the arguments, so you do not write it. You can give it yourself with angle brackets at the call.

```ts
const empty = first<string>([]);
const wrong = first<number>(["a", "b"]);
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

An explicit type is needed when there is nothing to infer from, for example an empty array.

> Tip: Let inference work. Write `first(marks)`, not `first<number>(marks)`, unless the compiler cannot tell.

### More than one type parameter

Use several placeholders when several types are involved. The usual names are `T`, `U`, `K`, `V`.

```ts
function pair<A, B>(left: A, right: B): [A, B] {
  return [left, right];
}

const entry = pair("Abel", 85);   // type: [string, number]
console.log(entry);
```

```text
[ 'Abel', 85 ]
```

A `[A, B]` is a tuple, an array with a fixed length and a type for each position. Here the tuple is `[string, number]`.

> Note: Names like `T` are only habits. For readability you may write `Item` or `TKey`. Any valid name works.

## Generic types and interfaces

Type aliases and interfaces can have type parameters too. This lets you describe a shape once and reuse it with different data.

```ts
interface ApiResponse<T> {
  ok: boolean;
  data: T;
}

type Student = { name: string; mark: number };

const one: ApiResponse<Student> = {
  ok: true,
  data: { name: "Sara", mark: 90 },
};

const many: ApiResponse<Student[]> = {
  ok: true,
  data: [{ name: "Abel", mark: 70 }],
};
```

`ApiResponse<Student>` fills the placeholder with `Student`, so `data` is a `Student`. In `many`, `data` is an array. If you write `data: 5` in `one`, you get `error TS2322: Type 'number' is not assignable to type 'Student'.`

Type aliases work the same way:

```ts
type Box<T> = { value: T };
type Pair<A, B> = { left: A; right: B };

const label: Box<string> = { value: "Menu" };
const point: Pair<number, number> = { left: 3, right: 4 };
```

You have already used generic types. `string[]` is the short form of `Array<string>`. `Promise<number>` is a promise that gives a number. `Record<string, number>` comes in the next lesson.

> Warning: A generic type must be given its arguments. Writing `const x: Box = ...` gives `error TS2314: Generic type 'Box<T>' requires 1 type argument(s).`

## Constraints with extends

Sometimes `T` may not be just anything. This function reads `.length`:

```ts
function longest<T>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}
```

```text
error TS2339: Property 'length' does not exist on type 'T'.
```

TypeScript is right. `T` could be a number, and numbers have no length. A **constraint** limits `T` with the word `extends`. Read it as "T must have at least this shape".

```ts
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

console.log(longest("tea", "coffee"));     // coffee
console.log(longest([1, 2, 3], [4, 5]));   // [ 1, 2, 3 ]
console.log(longest(10, 20));
```

```text
coffee
[ 1, 2, 3 ]
error TS2345: Argument of type 'number' is not assignable to parameter of type '{ length: number; }'.
```

Strings and arrays both have a numeric `length`, so both are accepted. Numbers are not, so the last call is an error. The result keeps its exact type: calling with strings gives a `string`, not just "something with length".

### Using one parameter to limit another: keyof

`keyof T` gives a union of the property names of `T`. Combined with a constraint it makes a safe property reader.

```ts
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const item = { name: "Tea", price: 15 };
console.log(getProp(item, "price"));   // 15
console.log(getProp(item, "colour"));
```

```text
15
error TS2345: Argument of type '"colour"' is not assignable to parameter of type '"name" | "price"'.
```

`K extends keyof T` means the key must be one of the names of `obj`. The return type `T[K]` is the type of that property, so `getProp(item, "price")` is a `number`. You will see `keyof` again in the next lesson.

## Default type parameters

A type parameter can have a **default**, used when no type is given and none can be inferred. It is written with `=`.

```ts
interface Result<T = string> {
  value: T;
}

const a: Result = { value: "ok" };              // T is string
const b: Result<number> = { value: 42 };        // T is number
```

Defaults can be combined with constraints: `<T extends object = {}>`. Parameters with defaults must come after those without, just like function parameters.

## Generic classes

A class can have type parameters too. This is a short look, because classes come in the next course. A stack stores items and gives the last one back first.

```ts
class Stack<T> {
  private items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  pop(): T | undefined {
    return this.items.pop();
  }
}

const orders = new Stack<string>();
orders.push("Tea");
orders.push(5);
```

```text
error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.
```

`new Stack<string>()` fixes `T` to `string` for this object. The same class works as `Stack<number>` for another. If you do not understand `class` yet, return to this example after the OOP lessons.

## Common mistakes

1. Using `any` instead of a type parameter. The code compiles but loses safety. Use `<T>` so the input type is kept.
2. Calling a property on an unconstrained `T`: `error TS2339: Property 'length' does not exist on type 'T'.` Add `extends { length: number }` or a similar constraint.
3. Forgetting the type argument on a generic type: `error TS2314: Generic type 'Box<T>' requires 1 type argument(s).` Write `Box<string>`.
4. Adding a type parameter that is used only once, like `function log<T>(x: T): void`. It adds nothing. Write `x: unknown` or a plain type.

## Try it

Create `generic.ts` on your machine:

```ts
function lastItem<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}

console.log(lastItem([3, 5, 9]));
console.log(lastItem(["tea", "cake"]));
console.log(lastItem([]));
```

Run `npx tsx generic.ts`. Expected output:

```text
9
cake
undefined
```

1. Hover over each call in your editor and read the inferred return type.
2. Add `const n: string | undefined = lastItem([3, 5, 9]);` and read the error `TS2322`.
3. Change the signature to `<T extends { id: number }>` and see which calls now fail.

## Exercises

1. Write `function wrap<T>(value: T): { value: T }`. Call it with a number and with a string and check the result types.
2. Write `interface Page<T> { items: T[]; page: number }` and create a `Page<string>` of cafe item names.
3. Write `function pluck<T, K extends keyof T>(list: T[], key: K): T[K][]` that returns one property from every object. Test it with a list of menu items and a wrong key.

## Quick check

- What does `<T>` mean in `function first<T>(items: T[])`? Answer: It declares a type parameter, a placeholder that TypeScript fills in from the call.
- What does `T extends { length: number }` do? Answer: It limits `T` to types that have a numeric `length`, so `T` can only be things like strings and arrays.
- Why is a generic better than `any`? Answer: A generic keeps the exact type from input to output, so the compiler still checks later code.

## Recap

- A type parameter such as `T` is a placeholder filled in when you call the function or use the type.
- TypeScript usually infers `T`, and you can give it explicitly with `<string>`.
- Interfaces, type aliases and classes can all be generic, for example `ApiResponse<Student>`.
- `extends` adds a constraint, and `K extends keyof T` limits a key to real property names.
- A default such as `<T = string>` is used when no type is given.
