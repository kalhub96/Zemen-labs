---
title: Variables and types
minutes: 18
---
Programs work with data: names, prices, scores. In this lesson you will learn how JavaScript stores data in variables and what kinds of data exist.

## Variables

A **variable** is a named box that holds a value. Create one with `const` or `let`:

```js
const studentName = "Hana";
let score = 70;
score = 85;
```

- `const` makes a variable that cannot be given a new value. Use it by default.
- `let` makes a variable you can change later.
- Older code uses `var`. Avoid it in new code.

Names are case sensitive: `score` and `Score` are different. By convention we write names in camelCase: `studentName`. A name cannot start with a digit or contain spaces.

> Warning: Changing a `const` gives the error `TypeError: Assignment to constant variable.` Read the message: it tells you what happened. Use `let` if you really need to change it.

## Types

Every value has a type. The main ones are:

- **string**: text in quotes, such as `"Hello"` or `'Hello'`.
- **number**: whole numbers and decimals, such as `42` and `3.14`.
- **boolean**: `true` or `false`.
- **undefined**: a variable that has no value yet.
- **null**: a value that means "nothing on purpose".
- **object** and **array**: groups of values, covered in later lessons.

The `typeof` operator tells you the type of a value:

```js
console.log(typeof "Hana");   // string
console.log(typeof 42);       // number
console.log(typeof true);     // boolean
```

`console.log` prints a value to the **console**, a place where developers see messages. Every browser has one in the developer tools. Our live editors show console output below the preview.

## Strings

Join strings with `+`, or use a **template literal** with backticks and `${}`. Template literals are easier to read:

```js
const name = "Hana";
const age = 19;
console.log("Name: " + name);
console.log(`${name} is ${age} years old`);
console.log(name.length);        // 4
console.log(name.toUpperCase()); // HANA
```

## Converting types

Input from a form is always a string. To use it as a number, convert it:

```js
const text = "25";
const n = Number(text);
console.log(n + 5);        // 30
console.log(text + 5);     // 255
```

The second line joins strings instead of adding. This is a very common bug. If a conversion fails you get `NaN`, which means "not a number".

## Run it

```live
<script>
  const student = "Hana";
  let grade = 82;
  console.log(`${student} has ${grade} points`);
  grade = grade + 5;
  console.log("After bonus:", grade);
  console.log(typeof student, typeof grade, typeof (grade > 50));
  console.log(Number("abc"));
</script>
<p>Open the console output below the preview.</p>
```

## Try it

Edit the script. Create `const cafeName` and `let cups = 3`. Print a sentence with a template literal. Add 2 to `cups` and print again. Then try to change `cafeName` and read the error message in the console.

## Recap

- Use `const` by default and `let` when a value must change.
- Main types: string, number, boolean, undefined, null.
- `typeof` shows a type, and `Number()` converts text to a number.
- Template literals with backticks make building text easy.
- `console.log` is your main tool for seeing what your code does.
