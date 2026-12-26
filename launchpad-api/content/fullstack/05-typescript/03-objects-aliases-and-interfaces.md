---
title: Objects, type aliases and interfaces
minutes: 35
---
Real programs work with objects: a student, a menu item, a club event. In this lesson you will describe the shape of an object with a type alias or an interface, mark properties as optional or read only, nest objects, and extend one type from another. This is the part of TypeScript you will write most often.

## Typing an object

An object type lists each property name and its type. You can write it directly after the variable name:

```ts
const student: { name: string; age: number } = {
  name: "Hanna",
  age: 19,
};

console.log(student.name); // Hanna
```

The type `{ name: string; age: number }` says: this object has a `name` that is a string and an `age` that is a number. Properties are separated by `;` or `,`. Both work.

TypeScript now guards the object in three ways.

```ts
const a: { name: string; age: number } = { name: "Hanna" };
```

```text
error TS2741: Property 'age' is missing in type '{ name: string; }' but required in type '{ name: string; age: number; }'.
```

```ts
console.log(student.emial);
```

```text
error TS2339: Property 'emial' does not exist on type '{ name: string; age: number; }'.
```

```ts
student.age = "nineteen";
```

```text
error TS2322: Type 'string' is not assignable to type 'number'.
```

So you cannot forget a property, mistype a name, or store the wrong kind of value. The second error is a typo catcher. In JavaScript, `student.emial` would silently give `undefined`.

> Tip: When you type `student.` in VS Code, the editor lists every valid property. That list comes from the type.

## Type aliases

Writing the same object type again and again is tiring. A **type alias** gives a type a name. It is made with the keyword `type`. By convention names start with a capital letter.

```ts
type Student = {
  name: string;
  age: number;
  year: number;
};

const s1: Student = { name: "Hanna", age: 19, year: 2 };
const s2: Student = { name: "Dawit", age: 21, year: 3 };

function describe(s: Student): string {
  return `${s.name} is in year ${s.year}`;
}

console.log(describe(s1));
```

```text
Hanna is in year 2
```

Line by line: `type Student = {...}` defines the shape once. After that, `Student` can be used like `string` or `number`: for variables, for parameters and for return types. A type alias exists only at compile time. It leaves no trace in the JavaScript.

Aliases can name any type, not only objects:

```ts
type Birr = number;
type Id = string | number;
```

## Interfaces

An **interface** is another way to name an object shape.

```ts
interface MenuItem {
  name: string;
  price: number;
  available: boolean;
}

const tea: MenuItem = { name: "Tea", price: 15, available: true };
```

It looks almost the same as a type alias. There is no `=` sign. Both work for objects, and later in this lesson you will see the small differences.

### Excess property checks

When you write an object literal directly, TypeScript rejects extra properties:

```ts
const cake: MenuItem = {
  name: "Cake",
  price: 60,
  available: true,
  calories: 300,
};
```

```text
error TS2353: Object literal may only specify known properties, and 'calories' does not exist in type 'MenuItem'.
```

This catches typos such as `availble`. The check applies to fresh literals only. If you first save the object in a variable and then pass the variable, extra properties are allowed. TypeScript only asks whether the object has everything that the type requires. This is called **structural typing**: the shape matters, not the name.

## Optional and readonly properties

### Optional properties

Add `?` after the name when a property may be missing.

```ts
interface Student {
  name: string;
  email?: string;
}

const a: Student = { name: "Hanna" };
const b: Student = { name: "Dawit", email: "dawit@example.com" };
```

Both objects are valid. The type of `email` is now `string | undefined`, so TypeScript makes you check before use:

```ts
console.log(a.email.length);
```

```text
error TS18048: 'a.email' is possibly 'undefined'.
```

Three safe ways to read it:

```ts
if (a.email !== undefined) {
  console.log(a.email.length);
}
console.log(a.email?.length);          // undefined if missing
console.log(a.email ?? "no email");    // default value
```

`?.` is **optional chaining**: it stops and gives `undefined` if the value is missing. `??` is the **nullish coalescing** operator: it uses the right side when the left side is `null` or `undefined`.

### Readonly properties

`readonly` means the property can be set when the object is created and never changed.

```ts
interface Course {
  readonly code: string;
  title: string;
}

const c: Course = { code: "CS101", title: "Intro to C++" };
c.title = "Intro to Programming";   // fine
c.code = "CS102";
```

```text
error TS2540: Cannot assign to 'code' because it is a read-only property.
```

Use `readonly` for ids and other values that must stay fixed.

> Note: `readonly` is a compile time check only. It does not freeze the object at run time. `Object.freeze` does that.

## Nested objects and arrays of objects

A property can itself be an object type or an array.

```ts
interface Address {
  city: string;
  subcity: string;
}

interface Club {
  name: string;
  address: Address;
  members: string[];
  founded?: number;
}

const club: Club = {
  name: "CS Club",
  address: { city: "Addis Ababa", subcity: "Bole" },
  members: ["Selam", "Abel"],
};

console.log(club.address.city);   // Addis Ababa
console.log(club.members.length); // 2
```

Naming the inner type (`Address`) keeps each definition short and lets you reuse it. An array of objects uses `Type[]`:

```ts
const clubs: Club[] = [club];
const cities = clubs.map((c) => c.address.city);   // string[]
```

### Methods in an interface

A property can hold a function. Write its parameters and return type:

```ts
interface Counter {
  count: number;
  increment(): void;
  add(n: number): number;
}
```

### Index signatures

When you do not know the property names in advance, use an **index signature**. It says: any string key is allowed, and its value has this type.

```ts
interface Marks {
  [subject: string]: number;
}

const marks: Marks = { math: 80, physics: 72 };
marks.chemistry = 90;
```

## Extending types

You often need a type that is the same as another, plus a few more fields. With interfaces use `extends`:

```ts
interface Person {
  name: string;
  age: number;
}

interface Student extends Person {
  studentId: string;
}

const s: Student = { name: "Hanna", age: 19, studentId: "UGR/1234/16" };
```

`Student` has `name`, `age` and `studentId`. An interface can extend several others: `interface A extends B, C {}`.

With type aliases, join types with `&`, called an **intersection**:

```ts
type Person = { name: string; age: number };
type Student = Person & { studentId: string };
```

## Interface or type?

For object shapes both work, and most code will behave the same. The differences:

- Interfaces use `extends`. Types use `&`.
- A type alias can name unions, tuples and primitives. An interface cannot: `type Id = string | number`.
- Two interfaces with the same name merge into one. Two type aliases with the same name are an error. Libraries use merging to add fields.
- Interface error messages are often a little clearer.

A simple rule: use `interface` for object shapes and `type` for everything else. Pick one style and keep it across your project.

## Common mistakes

1. Using a type as a value: `error TS2693: 'Student' only refers to a type, but is being used as a value here.` Types disappear at run time, so you cannot print them or compare with them.
2. Forgetting that an optional property can be `undefined`. Check it or use `??`.
3. Adding an extra field to a literal: `error TS2353: Object literal may only specify known properties`. Add the field to the type, or remove it.
4. Believing `readonly` protects data at run time. It does not.

## Try it

On your machine, create `club.ts`:

```ts
interface ClubEvent {
  readonly id: number;
  title: string;
  place?: string;
}

const events: ClubEvent[] = [
  { id: 1, title: "Hackathon", place: "Lab 2" },
  { id: 2, title: "Git workshop" },
];

for (const e of events) {
  console.log(`${e.id}: ${e.title} at ${e.place ?? "to be announced"}`);
}
```

1. Run `npx tsx club.ts`. Expected output:

```text
1: Hackathon at Lab 2
2: Git workshop at to be announced
```

2. Add `events[0].id = 5;` and run `npx tsc --noEmit club.ts`. Expected error: `error TS2540: Cannot assign to 'id' because it is a read-only property.`
3. Remove that line. Add a field `speaker: "Abel"` to the first event and read error `TS2353`.

## Exercises

1. Write an interface `Product` with `name`, `price` and an optional `description`. Create two products, one with and one without a description.
2. Create `Address` and `Student` interfaces where `Student` contains an `Address`. Write a function that prints `name lives in city`.
3. Write `Person`, then a `Teacher` that extends it with `subjects: string[]`. Add a function that takes a `Person` and pass a `Teacher` to it. Does it compile? Why?

## Quick check

- What does `?` after a property name do? Answer: It makes the property optional. Its type becomes the original type or `undefined`.
- Which keyword stops a property from being changed after creation? Answer: `readonly`
- How do you combine two object types with a type alias? Answer: With an intersection: `TypeA & TypeB`.

## Recap

- Object types list property names with their types, and `type` or `interface` gives them a name.
- `?` makes a property optional, and `readonly` blocks reassignment.
- TypeScript reports missing properties, unknown properties and wrong value types.
- Interfaces extend with `extends`, and type aliases combine with `&`.
- Use `interface` for object shapes and `type` for unions and other types.
