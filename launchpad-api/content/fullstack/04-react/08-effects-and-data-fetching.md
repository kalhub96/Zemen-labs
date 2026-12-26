---
title: Effects and data fetching
minutes: 40
---
Some work does not belong in drawing the screen: loading data from a server, starting a timer, changing the page title. React calls this work a side effect and gives you the `useEffect` hook for it. After this lesson you will run code at the right time, clean up after it, and load data with loading and error states.

## What is an effect

A **side effect** is anything a component does besides returning JSX: calling a server, setting a timer, writing to the browser title. Rendering itself must stay pure, meaning the same props and state always give the same JSX. Effects run after React has drawn the screen.

```jsx
import { useEffect, useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    document.title = "Clicks: " + count;
  }, [count]);

  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}
```

```text
(after 3 clicks) button: Clicked 3, browser tab title: Clicks: 3
```

Line by line:

- `useEffect` takes two arguments: a function (the effect) and an array (the dependencies).
- The function runs after the screen is drawn. It sets the tab title.
- `[count]` says: run again only when `count` changes.

## The dependency array

The second argument controls when the effect runs. There are three forms:

- No array: `useEffect(() => {...})` runs after every draw. Rarely what you want.
- Empty array: `useEffect(() => {...}, [])` runs once, after the first draw.
- With values: `useEffect(() => {...}, [a, b])` runs after the first draw and again whenever `a` or `b` changes.

```jsx
useEffect(() => {
  console.log("Component appeared");
}, []);

useEffect(() => {
  console.log("Search changed to", search);
}, [search]);
```

```text
Component appeared
Search changed to
(type "a") Search changed to a
```

**The rule:** put in the array every prop, state or variable from the component that the effect reads. If you read `search` inside, list `search`. The code checker called ESLint (a tool that finds mistakes) warns you with `React Hook useEffect has a missing dependency`. Fix the array, do not hide the warning.

> Note: In development, React Strict Mode runs each effect twice on purpose. It helps you find missing cleanup. It does not happen in the built app. Your logs may appear twice.

## Cleanup

Some effects start something that must be stopped: a timer, a listener. Return a **cleanup function** from the effect. React runs it before the next run of the effect and when the component leaves the screen.

```jsx
function Clock() {
  const [time, setTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const id = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{time}</p>;
}
```

```text
10:15:01
10:15:02
10:15:03
```

`setInterval` runs a function every 1000 milliseconds and gives back an id. The cleanup calls `clearInterval(id)`. Without it, a hidden `Clock` would keep ticking and you would stack a new timer on each appearance.

## Fetching data

`fetch` is the browser function that calls a server. It returns a promise, so you use `async` and `await` as in the JavaScript course. A good data component tracks three things: the data, whether it is loading, and whether there was an error.

```jsx
function EventList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("https://api.example.com/events");
        if (!res.ok) throw new Error("Server said " + res.status);
        const data = await res.json();
        setEvents(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Something went wrong: {error}</p>;
  return (
    <ul>
      {events.map((e) => <li key={e.id}>{e.title}</li>)}
    </ul>
  );
}
```

```text
Loading...                          (while waiting)
- Hackathon
- Git workshop                      (on success)
Something went wrong: Server said 500   (on a server error)
```

Explanation:

- We cannot make the effect function itself `async`, because an effect may only return nothing or a cleanup function. So we define `load` inside and call it.
- `fetch` only throws for network failures. A reply such as 404 or 500 does not throw, so we check `res.ok` and throw ourselves.
- `try`, `catch` and `finally` cover success, failure, and "always finish loading".
- The three `if` and `return` lines show one screen for each state: loading, error, data.
- `api.example.com` is a made up address. Use your own API, such as the one from the Node.js course.

> Tip: Start with `loading` as `true`. Then the first draw already shows "Loading..." and never flashes an empty list.

## Aborting a request

What if the user leaves the page, or changes the search, before the answer comes back? An old answer could arrive late and overwrite newer data. Cancel the old request with an **AbortController**.

```jsx
function Search({ query }) {
  const [results, setResults] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/events?q=" + encodeURIComponent(query), {
          signal: controller.signal,
        });
        setResults(await res.json());
      } catch (err) {
        if (err.name !== "AbortError") console.error(err);
      }
    }
    load();

    return () => controller.abort();
  }, [query]);

  return <p>{results.length} results</p>;
}
```

How it works: each run of the effect makes a new controller and passes its `signal` to `fetch`. The cleanup calls `abort()`, which cancels the old request before the new one starts. An aborted `fetch` throws an error named `AbortError`. That is expected, so we ignore it. `encodeURIComponent` makes the text safe inside a web address.

## The infinite loop mistake

This is the most famous effect bug:

```jsx
function Broken() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then((data) => setEvents(data));
  });

  return <p>{events.length}</p>;
}
```

There is no dependency array. The effect runs after every draw. It sets state, which causes a draw, which runs the effect, which sets state again, forever. The network tab fills with requests. The fix is to add `[]`.

A second version of the same bug puts an object or array created in the component into the dependencies:

```jsx
const options = { limit: 10 };
useEffect(() => { load(options); }, [options]);
```

A new `options` object is made on every draw, so React sees a change every time. Move the object outside the component, put its simple values in the array (`[limit]`), or compute it inside the effect.

## When not to use an effect

Effects are for talking to things outside React. Do not use them for work that you can do while drawing.

Do not copy state into state:

```jsx
// Not good
const [fullName, setFullName] = useState("");
useEffect(() => {
  setFullName(first + " " + last);
}, [first, last]);

// Good
const fullName = first + " " + last;
```

Do not use an effect to react to a click. Put that code in the event handler:

```jsx
function handleSubmit(e) {
  e.preventDefault();
  saveEvent(form);
}
```

Rules of thumb:

- Value computed from props or state: calculate it in the body of the component.
- Something that happens because the user did something: use an event handler.
- Something that must stay in sync with the outside world (server data, timers, the page title): use an effect.

## Common mistakes

- Effect with no array loops forever and the browser slows down. Add `[]` or the right dependencies.
- You mark the effect `async`: `useEffect(async () => ...)`. React warns: `An effect function must not return anything besides a function`. Define an inner async function and call it.
- You forget `res.ok` and treat a 404 page as data. Then `res.json()` may fail with `Unexpected token '<'`. Check `res.ok` first.
- You leave out a dependency, so the effect shows old data. ESLint says `missing dependency`. Add it to the array.

## Try it

In your Vite project make a `Joke` component. In an effect, fetch `https://official-joke-api.appspot.com/random_joke`, then show the `setup` and `punchline` fields. Add `loading` and `error` states. Expected: you see "Loading..." for a moment, then a joke. Turn off your internet and reload: you should see "Something went wrong". Add a button that loads a new joke and notice which state you need to change.

## Exercises

1. Write an effect that sets `document.title` to "Welcome, name" from an input, and test that the title changes as you type.
2. Make a stopwatch that adds 1 to a number every second, with a Start and Stop button. Clear the timer in the cleanup.
3. Build a search box that fetches events for the typed text. Use an AbortController so that a slow old request cannot replace a newer result.

## Quick check

- What does an empty dependency array mean? Answer: The effect runs once, after the first draw.
- Why check `res.ok` after `fetch`? Answer: `fetch` does not throw for 404 or 500 replies, so you must detect them yourself.
- Name a case where you should not use an effect. Answer: Computing a value from props or state, or reacting to a click. Do it in the component body or an event handler.

## Recap

- An effect runs code after drawing, to sync with something outside React.
- The dependency array decides when it runs: none means every draw, `[]` means once, values mean when they change.
- Return a cleanup function to stop timers, listeners and requests.
- Fetch with three states: loading, error and data, and check `res.ok`.
- Use `AbortController` in the cleanup to cancel old requests.
- Do not use effects for derived values or click reactions.
