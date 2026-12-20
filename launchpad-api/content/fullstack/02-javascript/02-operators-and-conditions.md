---
title: Operators and conditions
minutes: 20
---
Programs must make decisions: is the password right, did the student pass, is the cafe open. In this lesson you will learn operators and the `if` statement.

## Operators

Arithmetic operators: `+ - * /` and `%` (remainder) and `**` (power).

```js
console.log(10 + 3);   // 13
console.log(10 % 3);   // 1
console.log(2 ** 3);   // 8
```

Shortcuts: `x += 5` means `x = x + 5`. `x++` adds one.

Comparison operators give a boolean:

- `===` equal, `!==` not equal
- `>`, `<`, `>=`, `<=`

> Warning: Always use `===` and not `==`. The double version converts types first, so `"5" == 5` is true, which hides bugs. The triple version is strict: `"5" === 5` is false.

Logical operators combine booleans:

- `&&` means and. Both sides must be true.
- `||` means or. One side is enough.
- `!` means not.

## if, else if, else

```js
const mark = 74;

if (mark >= 90) {
  console.log("A");
} else if (mark >= 70) {
  console.log("B");
} else {
  console.log("Try again");
}
```

JavaScript checks the conditions from top to bottom and runs only the first block that is true. The order matters: if you put `mark >= 70` first, a mark of 95 would print B.

## Truthy and falsy

In a condition, some values act as false. These are the **falsy** values: `false`, `0`, `""` (empty string), `null`, `undefined` and `NaN`. Everything else is **truthy**.

```js
const name = "";
if (!name) {
  console.log("Please enter your name");
}
```

## The ternary operator

For a quick choice between two values:

```js
const status = mark >= 50 ? "pass" : "fail";
```

Read it as: if the test is true, use the first value, else the second.

## switch

When you compare one value to many options, `switch` can be tidy:

```js
const day = "Sat";
switch (day) {
  case "Sat":
  case "Sun":
    console.log("Weekend");
    break;
  default:
    console.log("Weekday");
}
```

Do not forget `break`, or the code continues into the next case.

## Run it

Change `mark` to different numbers and run again.

```live
<script>
  const mark = 74;
  const attended = true;
  let grade;
  if (mark >= 90) grade = "A";
  else if (mark >= 70) grade = "B";
  else if (mark >= 50) grade = "C";
  else grade = "F";
  console.log("Grade:", grade);
  console.log(mark >= 50 && attended ? "Passed with attendance" : "Check requirements");
  console.log("5" === 5, "5" == 5);
</script>
```

## Try it

Write a script with `const age = 17`. Print "Adult" if age is 18 or more, "Teenager" if 13 to 17, otherwise "Child". Use `&&` for the teenager check. Test with ages 5, 15 and 30.

## Recap

- Use `===` and `!==` for comparison.
- `&&`, `||` and `!` combine conditions.
- `if`, `else if` and `else` choose which block runs, and order matters.
- Falsy values are `false`, `0`, `""`, `null`, `undefined` and `NaN`.
- The ternary `test ? a : b` is a short if for values.
