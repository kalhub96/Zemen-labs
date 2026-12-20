---
title: Async JavaScript
minutes: 28
---
Some tasks take time: loading data from a server, waiting for a timer, reading a file. JavaScript does not freeze while it waits. In this lesson you will learn promises, async and await, and how fetch fits in. Our editors have no internet, so we use a fake delay function that behaves like a slow network.

## Why async

JavaScript runs one thing at a time. If it waited for a slow request, the whole page would stop responding. Instead, it starts the slow task and continues. When the task finishes, it runs your code. The built in `setTimeout` shows the idea:

```js
console.log("A");
setTimeout(() => console.log("B"), 1000);
console.log("C");
// prints A, C, then B after one second
```

## Promises

A **promise** is an object that stands for a result that is not ready yet. It has three states: pending, fulfilled (success with a value) or rejected (failure with an error).

Here is a fake function that pretends to load a student from a server:

```js
function fakeFetchStudent(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) resolve({ id, name: "Hana" });
      else reject(new Error("Invalid id"));
    }, 500);
  });
}
```

You use a promise with `.then` for success and `.catch` for failure:

```js
fakeFetchStudent(1)
  .then((student) => console.log(student.name))
  .catch((err) => console.log("Failed:", err.message));
```

## async and await

`async` and `await` make promise code read like normal top to bottom code.

```js
async function showStudent(id) {
  try {
    const student = await fakeFetchStudent(id);
    console.log("Got", student.name);
  } catch (err) {
    console.log("Failed:", err.message);
  }
}
```

- An `async` function always returns a promise.
- `await` pauses that function (not the whole page) until the promise settles.
- `try` and `catch` handle rejections, just like normal errors.

> Warning: `await` only works inside an `async` function, or at the top level of a module. Elsewhere you get a `SyntaxError`.

## fetch

In real projects, `fetch` gets data from a server. It returns a promise, and a second promise is needed to read the body:

```js
const response = await fetch("https://api.example.com/students");
if (!response.ok) throw new Error("Server error " + response.status);
const students = await response.json();
```

Always check `response.ok`, because fetch only rejects on network failure, not on a 404. We will meet fetch with real servers in the Node.js course. Our fake function has the same shape, so what you learn here transfers.

## Run it

```live
<p id="status">Loading...</p>
<script>
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function fakeFetch(id) {
    await wait(800);
    if (id < 0) throw new Error("Not found");
    return { id, name: "Hana" };
  }

  async function main() {
    console.log("start");
    try {
      const s = await fakeFetch(1);
      document.querySelector("#status").textContent = "Loaded " + s.name;
      await fakeFetch(-1);
    } catch (err) {
      console.log("Error:", err.message);
    }
    console.log("end");
  }
  main();
</script>
```

The text changes after 800 milliseconds, and the error is caught.

## Try it

1. Change the delay to 2000 and watch the status.
2. Load two students one after another with two `await` lines and print both names.
3. Load both at the same time with `const [a, b] = await Promise.all([fakeFetch(1), fakeFetch(2)]);` and compare how long it takes.

## Recap

- Async code lets slow tasks run without freezing the page.
- A promise is pending, fulfilled or rejected; use `.then` and `.catch`.
- `async` functions and `await` give a clean, readable style, with `try` and `catch` for errors.
- `fetch` returns a promise; check `response.ok` and call `response.json()`.
- `Promise.all` runs several promises in parallel.
