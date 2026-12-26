---
title: Conditional rendering and lists
minutes: 30
---
Real apps show different things in different situations, and they show lists of data. In this lesson you will show or hide parts of the screen with conditions, and turn arrays into lists with `map` and keys.

## Conditional rendering

**Conditional rendering** means that the JSX you return depends on a condition. React has no special syntax for it. You use plain JavaScript: `if`, the ternary operator and `&&`.

### Using if

An `if` statement before the `return` is the clearest choice for big differences.

```jsx
function Status({ isOpen }) {
  if (isOpen) {
    return <p>The cafe is open</p>;
  }
  return <p>The cafe is closed</p>;
}
```

```text
<Status isOpen={true} />   shows: The cafe is open
<Status isOpen={false} />  shows: The cafe is closed
```

A component can also return `null` to show nothing:

```jsx
function Banner({ message }) {
  if (!message) return null;
  return <div className="banner">{message}</div>;
}
```

### The ternary operator

Inside JSX you cannot write `if`, but you can write a ternary, which is an expression: `condition ? ifTrue : ifFalse`.

```jsx
function Greeting({ isLoggedIn, name }) {
  return (
    <h2>
      {isLoggedIn ? "Welcome back, " + name : "Please log in"}
    </h2>
  );
}
```

You can choose between two pieces of JSX as well:

```jsx
{isLoggedIn ? <LogoutButton /> : <LoginButton />}
```

Ternaries also change attributes and classes:

```jsx
<p className={isOpen ? "open" : "closed"}>Cafe</p>
<button disabled={seats === 0}>{seats === 0 ? "Full" : "Join"}</button>
```

### The and operator

When there is no "else" part, use `&&`. If the left side is truthy, the right side is shown. If it is falsy, nothing is shown.

```jsx
function Inbox({ unread }) {
  return (
    <div>
      <h2>Inbox</h2>
      {unread > 0 && <p>You have {unread} new messages</p>}
    </div>
  );
}
```

```text
unread = 3  shows: You have 3 new messages
unread = 0  shows: (nothing extra)
```

> Warning: Do not put a number on the left of `&&`. If `unread` is `0`, then `0 && ...` gives `0`, and React shows the digit 0 on the page. Write `unread > 0 && ...` so the left side is a true boolean.

Reminder from lesson 2: `true`, `false`, `null` and `undefined` display nothing. That is why the `&&` pattern works.

### Which one to use

- `if` with an early `return`: very different screens, or `null`.
- Ternary: two options inside JSX.
- `&&`: show something or nothing.
- For three or more options, use `if` or a variable, not nested ternaries.

```jsx
let badge;
if (points >= 300) badge = "Gold";
else if (points >= 100) badge = "Silver";
else badge = "Bronze";

return <p>{badge}</p>;
```

## Rendering lists with map

Most data comes as an array. You turn each item into JSX with the array method `map`, which returns a new array. React can display an array of JSX elements.

```jsx
function MenuList() {
  const menu = ["Macchiato", "Tea", "Sambusa"];

  return (
    <ul>
      {menu.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
```

```text
- Macchiato
- Tea
- Sambusa
```

How it works: `menu.map(...)` calls the arrow function for each string and collects the returned `li` elements into an array. React shows that array in the `ul`. The braces are needed because `map` is JavaScript.

### Lists of objects

```jsx
const events = [
  { id: 1, title: "Hackathon", date: "Mar 8" },
  { id: 2, title: "Git workshop", date: "Mar 15" },
  { id: 3, title: "Quiz night", date: "Mar 22" },
];

function EventList() {
  return (
    <ul>
      {events.map((event) => (
        <li key={event.id}>
          {event.title} on {event.date}
        </li>
      ))}
    </ul>
  );
}
```

```text
- Hackathon on Mar 8
- Git workshop on Mar 15
- Quiz night on Mar 22
```

### Using a component for each item

It is clean to make a component for the row and pass the fields:

```jsx
{events.map((event) => (
  <EventCard key={event.id} title={event.title} date={event.date} />
))}
```

The `key` stays on the element inside `map`, not inside the `EventCard` function.

### Filter, then map

`filter` and `map` combine well. This shows only events after a number:

```jsx
{events
  .filter((e) => e.id > 1)
  .map((e) => (
    <li key={e.id}>{e.title}</li>
  ))}
```

### An empty list

Show a friendly message when the list is empty:

```jsx
{events.length === 0 ? <p>No events yet</p> : (
  <ul>
    {events.map((e) => <li key={e.id}>{e.title}</li>)}
  </ul>
)}
```

## Keys

React asks for a `key` on each item in a list. A **key** is a value that identifies one item among its siblings. When the list changes, React uses keys to know which item was added, removed or moved, so it updates only what is needed and keeps each item's state with the right item.

Rules for keys:

- Keys must be unique among siblings in the same list. They need not be unique in the whole app.
- Keys must be stable. The same item must have the same key every time.
- Use an id from your data, such as a database id.
- Do not generate keys in render with `Math.random()`. Every draw gives new keys, and React rebuilds all items.
- Using the array index (`key={index}`) is acceptable only for a list that never changes order and never gets items added or removed in the middle. Otherwise, it causes bugs such as text typed in one row appearing in another row.

If you forget the key, the console shows: `Each child in a list should have a unique "key" prop.`

### Keys on fragments

When each item needs two sibling elements, use the long fragment so you can set a key:

```jsx
import { Fragment } from "react";

{terms.map((t) => (
  <Fragment key={t.id}>
    <dt>{t.word}</dt>
    <dd>{t.meaning}</dd>
  </Fragment>
))}
```

## The same idea in plain JavaScript

The live block below filters and maps an array into list items, then shows a message when the list is empty. This is the same logic as the JSX above.

```live
<ul id="list"></ul>
<p id="empty"></p>
<script>
  const events = [
    { id: 1, title: "Hackathon", past: false },
    { id: 2, title: "Quiz night", past: true },
    { id: 3, title: "Git workshop", past: false },
  ];
  const upcoming = events.filter((e) => !e.past);
  document.querySelector("#list").innerHTML =
    upcoming.map((e) => "<li>" + e.title + "</li>").join("");
  document.querySelector("#empty").textContent =
    upcoming.length === 0 ? "No events yet" : "";
  console.log(upcoming.length + " upcoming");
</script>
```

Change `past` to `true` for all events and run it again. The message "No events yet" should appear.

## Common mistakes

- Warning `Each child in a list should have a unique "key" prop`. Add `key={item.id}` to the outer element returned by `map`.
- The page shows a stray `0`. You wrote `{count && <p>...</p>}` with `count` equal to 0. Use `{count > 0 && ...}`.
- You use `forEach` and nothing shows. `forEach` returns nothing. Use `map`, which returns the elements.
- You forget `return` when the arrow function has curly braces: `items.map((i) => { <li>{i}</li> })` shows nothing. Use parentheses `( ... )` for an implicit return, or write `return`.

## Try it

In your Vite project show a menu with a "show only cheap items" button. Put this in `App.jsx`:

```jsx
import { useState } from "react";

const menu = [
  { id: 1, name: "Macchiato", price: 25 },
  { id: 2, name: "Tea", price: 15 },
  { id: 3, name: "Sambusa", price: 10 },
  { id: 4, name: "Cake", price: 60 },
];

function App() {
  const [cheapOnly, setCheapOnly] = useState(false);
  const shown = cheapOnly ? menu.filter((m) => m.price <= 20) : menu;

  return (
    <div>
      <button onClick={() => setCheapOnly(!cheapOnly)}>
        {cheapOnly ? "Show all" : "Show cheap only"}
      </button>
      <ul>
        {shown.map((m) => (
          <li key={m.id}>{m.name}: {m.price} birr</li>
        ))}
      </ul>
    </div>
  );
}

export default App;
```

At first you should see four items. After you click the button you should see only Tea and Sambusa, and the button text changes.

## Exercises

1. Show "Good morning" or "Good afternoon" depending on a variable `hour`. Use a ternary.
2. Render an array of five student names as a numbered list with `ol`, using the name as key. Then change it to objects with ids.
3. Add an input where you type a search word. Show only menu items whose name includes the word, and show "No results" when none match.

## Quick check

- What does `{items.length > 0 && <List />}` do? Answer: It shows `List` only when the array is not empty, and shows nothing otherwise.
- Why does React need a `key` on list items? Answer: Keys identify each item so React can update, add, remove and reorder items correctly.
- Why avoid `key={index}` for lists that change? Answer: When items are added, removed or reordered, the index no longer stays with the same item, which causes wrong updates and mixed up input values.

## Recap

- Choose what to show with `if`, the ternary operator and `&&`.
- A component can return `null` to show nothing.
- Put a real boolean on the left of `&&` so that `0` is not shown.
- Turn arrays into elements with `map`, and chain `filter` before it.
- Give each list item a stable, unique `key`, preferably the id from your data.
