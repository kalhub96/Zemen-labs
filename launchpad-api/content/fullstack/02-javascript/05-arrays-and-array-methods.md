---
title: Arrays and array methods
minutes: 25
---
An array holds a list of values in order: students, prices, tasks. Modern JavaScript has powerful array methods that replace many loops. In this lesson you will learn the basics and the three most important methods: map, filter and reduce.

## Array basics

```js
const fruits = ["mango", "banana", "avocado"];
console.log(fruits[0]);       // mango (counting starts at 0)
console.log(fruits.length);   // 3
fruits.push("papaya");        // add to the end
fruits.pop();                 // remove from the end
console.log(fruits.includes("banana")); // true
```

The first item has **index** 0, the second 1, and so on. The last item is at `length - 1`. A `const` array can still change its items. `const` only stops you from replacing the whole array.

## map: transform every item

`map` calls your function on each item and returns a **new** array of the results.

```js
const prices = [20, 35, 15];
const withTax = prices.map((p) => p * 1.15);
console.log(withTax); // [23, 40.25, 17.25]
```

The original array is not changed. The new array has the same length.

## filter: keep some items

`filter` keeps the items for which your function returns true.

```js
const marks = [45, 70, 88, 30];
const passed = marks.filter((m) => m >= 50);
console.log(passed); // [70, 88]
```

## reduce: combine into one value

`reduce` walks through the array and carries a running result, called the **accumulator**.

```js
const total = [20, 35, 15].reduce((sum, p) => sum + p, 0);
console.log(total); // 70
```

Here `sum` starts at `0` (the second argument). For each price, the function returns the new sum. After the last item, `reduce` gives the final sum.

> Tip: Always give `reduce` a starting value. Without one it uses the first item, and an empty array causes an error.

## Other useful methods

- `find(fn)` returns the first matching item, or `undefined`.
- `some(fn)` is true if any item matches. `every(fn)` is true if all match.
- `sort()` sorts in place. For numbers, use `arr.sort((a, b) => a - b)`, because plain `sort()` compares as text.
- `forEach(fn)` runs a function for each item and returns nothing.

You can chain methods, because `map` and `filter` return arrays:

```js
const result = marks.filter((m) => m >= 50).map((m) => m + 5);
```

## Run it

```live
<script>
  const orders = [
    { item: "coffee", price: 25 },
    { item: "tea", price: 15 },
    { item: "cake", price: 60 },
  ];
  const names = orders.map((o) => o.item);
  const cheap = orders.filter((o) => o.price < 30);
  const total = orders.reduce((sum, o) => sum + o.price, 0);
  console.log(names);
  console.log(cheap);
  console.log("Total:", total);
  console.log(orders.find((o) => o.item === "tea"));
</script>
```

The items here are objects with `item` and `price`. We study objects in the next lesson, but you can read `o.price` as "the price of this order".

## Try it

1. Add an order of `{ item: "juice", price: 30 }`.
2. Use `filter` to list only the orders of 30 or more.
3. Use `map` to create an array of strings like `"coffee: 25 birr"`.
4. Print the average price using `reduce` and `length`.

## Recap

- Array indexes start at 0 and `length` tells the size.
- `map` transforms each item into a new array.
- `filter` keeps only the items that pass a test.
- `reduce` turns the array into one value, with a starting value.
- `find`, `some`, `every` and `sort` handle common searches.
