---
title: Functions
minutes: 22
---
A function is a named piece of code you can run again and again. Functions keep programs short, organized and easy to test. In this lesson you will learn to write and use them.

## Declaring and calling

```js
function greet(name) {
  return "Hello, " + name + "!";
}

console.log(greet("Hana"));   // Hello, Hana!
console.log(greet("Dawit"));  // Hello, Dawit!
```

- `function` starts the declaration and `greet` is the name.
- `name` is a **parameter**: a placeholder for the input.
- `return` sends a value back to the caller. Code after `return` does not run.
- `greet("Hana")` is a **call**. `"Hana"` is the **argument**, the real value.

If a function has no `return`, it gives back `undefined`.

> Note: Writing `greet` without brackets does not call the function. It just names it. You need `greet()`.

## Default values

```js
function price(amount, tax = 0.15) {
  return amount * (1 + tax);
}
console.log(price(100));       // 115
console.log(price(100, 0));    // 100
```

## Arrow functions

A shorter way to write a function, used a lot in modern code:

```js
const double = (n) => n * 2;
const add = (a, b) => a + b;
console.log(double(4), add(2, 3)); // 8 5
```

With one expression, the value after `=>` is returned automatically. For more lines, use braces and `return`.

## Scope

A variable created inside a function exists only there. This is called **scope**.

```js
function test() {
  const secret = 42;
}
test();
console.log(secret); // ReferenceError: secret is not defined
```

Variables created outside functions can be read inside them. Prefer passing values as arguments over using outside variables.

## Functions as values

In JavaScript a function is a value, like a number. You can pass it to another function. This is the idea behind array methods and events, which come soon:

```js
function repeat(times, action) {
  for (let i = 0; i < times; i++) action(i);
}
repeat(3, (i) => console.log("Round", i));
```

A function you pass to another is called a **callback**.

## Run it

```live
<script>
  function average(numbers) {
    let sum = 0;
    for (const n of numbers) sum += n;
    return sum / numbers.length;
  }
  const isPass = (mark) => mark >= 50;

  const marks = [45, 70, 88];
  console.log("Average:", average(marks));
  for (const m of marks) {
    console.log(m, isPass(m) ? "pass" : "fail");
  }
</script>
```

## Try it

Write a function `celsiusToFahrenheit(c)` that returns `c * 9 / 5 + 32`. Print the result for 0, 25 and 100 (you should get 32, 77 and 212). Then write an arrow function `isEven(n)` that returns true when `n % 2 === 0`.

## Recap

- A function has a name, parameters and a body, and `return` gives back a value.
- Call it with brackets and arguments: `greet("Hana")`.
- Default values fill in missing arguments.
- Arrow functions `(a, b) => a + b` are a short form.
- Variables inside a function are local to it, and functions can be passed as callbacks.
