---
title: Loops
minutes: 18
---
A loop repeats code. Without loops you would write the same line a hundred times. In this lesson you will learn the three loops you will use most.

## The for loop

```js
for (let i = 1; i <= 3; i++) {
  console.log("Cup number", i);
}
```

A `for` loop has three parts in the brackets:

1. Start: `let i = 1` runs once at the beginning.
2. Condition: `i <= 3` is checked before every round. The loop stops when it is false.
3. Step: `i++` runs after every round.

The code in braces is called the **body**. This loop prints three lines, for i equal to 1, 2 and 3.

> Warning: If the condition never becomes false, you get an infinite loop and the page freezes. Check that your step moves toward the end.

## The while loop

Use `while` when you do not know in advance how many rounds you need:

```js
let money = 50;
while (money >= 15) {
  console.log("Buy a coffee, money left:", money - 15);
  money -= 15;
}
```

It repeats as long as the condition is true.

## for...of

To go through the items of an array one by one, `for...of` is the cleanest:

```js
const drinks = ["tea", "coffee", "juice"];
for (const drink of drinks) {
  console.log("We sell", drink);
}
```

An array is an ordered list written in square brackets. We study arrays in detail in lesson five.

## break and continue

- `break` leaves the loop immediately.
- `continue` skips to the next round.

```js
for (let n = 1; n <= 10; n++) {
  if (n % 2 === 0) continue;   // skip even numbers
  if (n > 7) break;            // stop after 7
  console.log(n);              // 1 3 5 7
}
```

## Common pattern: totals

Loops often build a result:

```js
const prices = [20, 35, 15];
let total = 0;
for (const price of prices) {
  total += price;
}
console.log("Total:", total); // 70
```

## Run it

This prints a multiplication table and a total of marks.

```live
<script>
  const table = 7;
  for (let i = 1; i <= 5; i++) {
    console.log(`${table} x ${i} = ${table * i}`);
  }
  const marks = [60, 85, 72, 91];
  let sum = 0;
  for (const m of marks) {
    sum += m;
  }
  console.log("Average:", sum / marks.length);
</script>
```

## Try it

1. Change `table` to your favorite number and loop up to 10.
2. Add a `continue` so that rows with an odd result are skipped.
3. Write a loop that counts down from 5 to 1 and then prints "Go". Hint: start at 5, use `i >= 1` and `i--`.

## Recap

- `for (start; condition; step)` is best when you know the number of rounds.
- `while (condition)` repeats until the condition is false.
- `for (const x of array)` visits each item.
- `break` stops a loop and `continue` skips to the next round.
- Beware of infinite loops: make sure the condition can become false.
