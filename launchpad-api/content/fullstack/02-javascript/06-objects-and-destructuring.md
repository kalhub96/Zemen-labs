---
title: Objects and destructuring
minutes: 22
---
An object groups related values under names, like a record about one student. Objects are everywhere in JavaScript. In this lesson you will create them, read them and unpack them with destructuring.

## Creating objects

```js
const student = {
  name: "Hana",
  year: 2,
  courses: ["Math", "Physics"],
  isActive: true,
};
```

Each entry is a **property**: a key, a colon and a value. Properties are separated by commas. Values can be any type, including arrays and other objects.

Read and change properties with a dot, or with square brackets when the key is in a variable:

```js
console.log(student.name);        // Hana
student.year = 3;
student.email = "hana@example.com";   // add a new property
const key = "name";
console.log(student[key]);        // Hana
```

Reading a property that does not exist gives `undefined`. Reading inside a missing object causes an error. Optional chaining `?.` avoids it:

```js
console.log(student.address?.city); // undefined, no error
```

## Methods

A property that holds a function is a **method**:

```js
const cafe = {
  name: "Campus Cafe",
  open() { return `${this.name} is open`; },
};
console.log(cafe.open());
```

`this` means the object the method was called on.

## Looping over an object

```js
for (const [key, value] of Object.entries(student)) {
  console.log(key, value);
}
```

`Object.keys(obj)` and `Object.values(obj)` give arrays of the keys and the values.

## Destructuring

Destructuring unpacks values into variables in one line:

```js
const { name, year } = student;
console.log(name, year);

const { name: fullName, level = "beginner" } = student;
```

- `name: fullName` renames while unpacking.
- `level = "beginner"` gives a default when the property is missing.

It works for arrays too, by position:

```js
const [first, second] = ["mango", "banana", "papaya"];
```

It is very useful in function parameters:

```js
function describe({ name, year }) {
  return `${name}, year ${year}`;
}
```

## Copying with spread

The spread operator `...` copies properties into a new object:

```js
const updated = { ...student, year: 4 };
```

The original stays unchanged, and `year` is replaced in the copy.

## Run it

```live
<script>
  const student = { name: "Hana", year: 2, marks: [80, 90, 70] };
  const { name, marks } = student;
  const avg = marks.reduce((s, m) => s + m, 0) / marks.length;
  console.log(`${name} average: ${avg}`);

  const next = { ...student, year: student.year + 1 };
  console.log(student.year, next.year);

  for (const [k, v] of Object.entries(student)) {
    console.log(k, "=>", v);
  }
</script>
```

## Try it

Create an object for a book with `title`, `author` and `pages`. Print its title with destructuring. Make a copy with spread where `pages` is 300. Add a method `summary()` that returns a sentence about the book.

## Recap

- Objects store named values: `{ key: value }`.
- Read with `obj.key` or `obj["key"]`, and use `?.` for safe reading.
- Destructuring `const { a, b } = obj` unpacks properties into variables.
- Spread `{ ...obj, key: newValue }` makes a changed copy.
- `Object.entries`, `keys` and `values` help you loop over objects.
