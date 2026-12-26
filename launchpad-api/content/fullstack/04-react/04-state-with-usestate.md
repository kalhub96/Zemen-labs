---
title: State with useState
minutes: 35
---
State is data that a component remembers and that can change. When state changes, React draws the component again. After this lesson you will use `useState` with numbers, text, objects and arrays, and you will know the rules for updating each.

## Why we need state

Try this component. It looks right, but the button does nothing visible.

```jsx
function Counter() {
  let count = 0;

  function add() {
    count = count + 1;
    console.log(count);
  }

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={add}>Add</button>
    </div>
  );
}
```

The console prints 1, 2, 3, but the page always shows 0. There are two reasons:

1. Changing a normal variable does not tell React to draw the screen again.
2. Each time React runs the component function, local variables start from scratch, so `count` would be 0 again.

State fixes both problems. It stores the value outside the function call, and it tells React to draw again when it changes.

## useState

`useState` is a **hook**: a special function whose name starts with `use` and that gives a component extra powers. Import it from React:

```jsx
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Add</button>
    </div>
  );
}
```

```text
Count: 0
(after one click) Count: 1
(after two clicks) Count: 2
```

Line by line:

- `useState(0)` creates a state variable with the **initial value** 0. The initial value is used only on the first draw.
- It returns an array of two items: the current value and a function to change it.
- `const [count, setCount] = ...` uses array destructuring to name them. The convention is `thing` and `setThing`.
- `setCount(count + 1)` stores a new value and asks React to draw the component again.
- On the next draw, `useState` returns the new value, so the page shows 1.

### State can hold any value

```jsx
const [name, setName] = useState("");
const [isOpen, setIsOpen] = useState(false);
const [items, setItems] = useState([]);
const [user, setUser] = useState({ name: "Selam", age: 20 });
const [selected, setSelected] = useState(null);
```

Use `""` for text, `false` for a switch, `[]` for a list, `{}` for an object, and `null` for "nothing yet".

### Each component has its own state

If you show `<Counter />` twice, each one has its own separate count. State belongs to one place in the tree.

## What happens on a re render

A **re render** means React calls your component function again to get new JSX. Then React compares the new result with the old one and changes only the parts of the page that are different.

1. The user clicks a button.
2. The click handler calls `setCount`.
3. React calls `Counter()` again. This time `useState` gives the new value.
4. React updates the changed text on the page.

An important detail: the state value is a **snapshot** for one render. Inside one render, `count` never changes.

```jsx
function Demo() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
    console.log(count);
  }

  return <button onClick={handleClick}>Count is {count}</button>;
}
```

```text
0
```

The first click logs 0, not 1. The variable `count` in that render is 0. The new value 1 will appear in the next render.

## Updating with the previous value

Look at this code. What do you expect after one click?

```jsx
function addThree() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}
```

You may expect 3, but you get 1. Each line uses the same snapshot, where `count` is 0, so each line says `setCount(1)`. React also **batches** updates: it collects all the set calls in one event and draws only once at the end.

When the new value depends on the old value, pass a function. It is called an **updater function**, and it receives the latest value:

```jsx
function addThree() {
  setCount((c) => c + 1);
  setCount((c) => c + 1);
  setCount((c) => c + 1);
}
```

Now the result is 3. React runs the three updaters in order, each one using the result of the one before.

> Tip: Rule of thumb. If the new state is computed from the old state, use `setX((old) => ...)`. If it is a fixed value, such as `setOpen(false)`, pass the value.

## State with objects

State must be treated as read only. Never change an object in place. Create a new object with the spread syntax and set that.

```jsx
function Profile() {
  const [user, setUser] = useState({ name: "Selam", level: "Bronze" });

  function promote() {
    setUser({ ...user, level: "Silver" });
  }

  return (
    <div>
      <p>{user.name} is {user.level}</p>
      <button onClick={promote}>Promote</button>
    </div>
  );
}
```

```text
Selam is Bronze
(after click) Selam is Silver
```

`{ ...user, level: "Silver" }` copies every property of `user` and then replaces `level`. This is an **immutable update**: the old object is left alone and a new object is made.

The wrong way is `user.level = "Silver"; setUser(user);`. React sees the same object, decides nothing changed, and may skip the update.

For an object inside an object, copy each level:

```jsx
setUser({ ...user, address: { ...user.address, city: "Hawassa" } });
```

## State with arrays

The same rule applies to arrays. Do not use `push`, `splice`, `sort` or `reverse` on state directly, because they change the original. Use methods that return a new array.

### Add an item

```jsx
const [tasks, setTasks] = useState(["Read notes", "Push code"]);

setTasks([...tasks, "Call team"]);
```

The spread `...tasks` copies the old items, and the new item goes at the end. To add at the start: `[ "Call team", ...tasks ]`.

### Remove an item

```jsx
setTasks(tasks.filter((t) => t !== "Push code"));
```

`filter` keeps the items that pass the test and returns a new array.

### Change an item

```jsx
const [students, setStudents] = useState([
  { id: 1, name: "Abel", passed: false },
  { id: 2, name: "Hana", passed: false },
]);

function pass(id) {
  setStudents(
    students.map((s) => (s.id === id ? { ...s, passed: true } : s))
  );
}
```

`map` goes through each student. For the matching id it returns a changed copy, and for all others it returns the same item.

Reference list of safe and unsafe methods:

- Safe, return new arrays: `[...arr, x]`, `filter`, `map`, `slice`, `concat`, `[...arr].sort()`.
- Unsafe, change the original: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`.

## The same idea in plain JavaScript

Here the "state" is a variable, and we replace the whole array each time instead of changing it. A draw function shows the result. React does this drawing for you.

```live
<ul id="list"></ul>
<button id="add">Add</button>
<button id="del">Remove first</button>
<script>
  let tasks = ["Read notes"];
  const draw = () => {
    document.querySelector("#list").innerHTML = tasks.map((t) => "<li>" + t + "</li>").join("");
    console.log(tasks.length + " tasks");
  };
  document.querySelector("#add").onclick = () => {
    tasks = [...tasks, "Task " + (tasks.length + 1)];
    draw();
  };
  document.querySelector("#del").onclick = () => {
    tasks = tasks.slice(1);
    draw();
  };
  draw();
</script>
```

Each click makes a new array with spread or `slice`, and then draws. That is the pattern React expects.

## Common mistakes

- Changing state directly, such as `count = count + 1` or `items.push(x)`. The screen does not update. Always call the setter with a new value.
- Reading state right after setting it and expecting the new value. Remember the snapshot. Use the value you computed, or read it on the next render.
- Calling the setter during rendering, such as `setCount(1)` in the body of the component. The error is `Too many re-renders. React limits the number of renders to prevent an infinite loop.` Call setters only inside event handlers and effects.
- Calling a hook inside an `if` or a loop. The error is `React Hook "useState" is called conditionally`. Hooks must run at the top level of a component, in the same order every time.

## Try it

In your Vite project replace `App.jsx` with a counter that has three buttons:

```jsx
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <h1>{count}</h1>
      <button onClick={() => setCount((c) => c - 1)}>Minus</button>
      <button onClick={() => setCount(0)}>Reset</button>
      <button onClick={() => setCount((c) => c + 1)}>Plus</button>
    </div>
  );
}

export default App;
```

Click Plus three times and the heading should show 3. Click Reset and it returns to 0. Then add a `step` state and change the buttons so they add and subtract `step`.

## Exercises

1. Make a like button that shows "Likes: 0" and adds one each click.
2. Keep a list of club members in state with the names "Abel" and "Hana". Add a button that adds "Dawit" to the end and a button that removes the first member.
3. Keep an object `{ name: "Selam", points: 0 }` in state. Add a button that adds 10 points without losing the name. Then change the button so three quick calls in one click give 30 points.

## Quick check

- What two things does `setCount` do? Answer: It saves the new value and asks React to render the component again.
- Why is `setCount(count + 1)` three times in a row worth only 1? Answer: Each call uses the same snapshot of `count`. Use `setCount((c) => c + 1)` to build on the latest value.
- How do you remove an item from an array in state? Answer: Create a new array with `filter` and pass it to the setter. Do not use `splice`.

## Recap

- State is memory for a component. `useState(initial)` returns the value and a setter.
- Calling the setter saves the value and causes a re render.
- State is a snapshot in each render, and updates are batched.
- Use `setX((old) => ...)` when the new value depends on the old one.
- Never change objects or arrays in state. Make copies with spread, `map` and `filter`.
- Call hooks at the top level of a component, never in conditions or loops.
