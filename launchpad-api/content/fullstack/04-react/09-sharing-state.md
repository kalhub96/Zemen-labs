---
title: Sharing state
minutes: 40
---
When two components need the same data, or when state grows complicated, you need tools to organise it. This lesson teaches four: lifting state up, `useReducer`, `useContext` and custom hooks. After it you will know which one to pick for each situation.

## Lifting state up

If two sibling components need the same value, you cannot copy it between them. Move the state to their closest common parent and pass it down as props. This is called **lifting state up**.

Here a search box and a list both need the search text:

```jsx
import { useState } from "react";

function SearchBox({ query, onQueryChange }) {
  return (
    <input value={query} onChange={(e) => onQueryChange(e.target.value)} />
  );
}

function EventList({ events, query }) {
  const shown = events.filter((e) =>
    e.title.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <ul>
      {shown.map((e) => <li key={e.id}>{e.title}</li>)}
    </ul>
  );
}

function App() {
  const [query, setQuery] = useState("");
  const events = [
    { id: 1, title: "Hackathon" },
    { id: 2, title: "Git workshop" },
  ];

  return (
    <div>
      <SearchBox query={query} onQueryChange={setQuery} />
      <EventList events={events} query={query} />
    </div>
  );
}
```

```text
(empty box)    Hackathon, Git workshop
(type "git")   Git workshop
```

Explanation:

- `App` owns the state `query`. It is the closest parent of both children.
- Data flows down: `query` is passed as a prop to both.
- Changes flow up: `SearchBox` receives a function `onQueryChange` and calls it. That function is `setQuery`.

> Tip: Ask "who needs this value?" Put the state in the lowest component that contains all of them. Not higher.

## useReducer

When a component has many related state changes, many `useState` calls and handlers become messy. `useReducer` puts all the changes in one function. A **reducer** is a function that takes the current state and an action (a small object that says what happened) and returns the new state.

```jsx
import { useReducer } from "react";

function eventsReducer(state, action) {
  switch (action.type) {
    case "add":
      return [...state, { id: action.id, title: action.title }];
    case "delete":
      return state.filter((e) => e.id !== action.id);
    default:
      throw new Error("Unknown action: " + action.type);
  }
}

function App() {
  const [events, dispatch] = useReducer(eventsReducer, []);

  return (
    <div>
      <button onClick={() => dispatch({ type: "add", id: Date.now(), title: "Quiz night" })}>
        Add
      </button>
      <ul>
        {events.map((e) => (
          <li key={e.id}>
            {e.title}
            <button onClick={() => dispatch({ type: "delete", id: e.id })}>x</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

```text
(click Add twice)   Quiz night x
                    Quiz night x
(click one x)       Quiz night x
```

Line by line:

- `useReducer(eventsReducer, [])` takes the reducer and the start state. It returns the state and a function called `dispatch`.
- `dispatch({ type: "add", ... })` sends an action. React calls the reducer with the old state and that action.
- The reducer uses `switch` on `action.type`. Each case returns a new array. It never changes the old one.
- The `default` case throws, so a typo in an action name shows up at once.

A reducer must be pure: no fetch, no random numbers, no changing the old state. The `id` is created before dispatch for this reason.

Use `useReducer` when: many handlers change the same state, the next state depends on the old one in complex ways, or you want all the rules in one place.

## useContext

Passing a prop through five components that do not use it is called **prop drilling**. It is tiring. **Context** lets a parent make a value available to every component below it, with no props.

Three steps: create, provide, use.

```jsx
import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const value = { theme, toggle: () => setTheme(theme === "light" ? "dark" : "light") };
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

function ThemeButton() {
  const { theme, toggle } = useContext(ThemeContext);
  return <button onClick={toggle}>Theme: {theme}</button>;
}

function App() {
  return (
    <ThemeProvider>
      <ThemeButton />
    </ThemeProvider>
  );
}
```

```text
Theme: light
(click) Theme: dark
```

Explanation:

- `createContext("light")` makes the context. The argument is a default used when there is no provider.
- In React 19 you write the context itself as the provider: `<ThemeContext value={value}>`. In older code you will see `<ThemeContext.Provider value={value}>`. Both are understood.
- `children` is the special prop with whatever is placed between the tags.
- `useContext(ThemeContext)` reads the value in any component below the provider. When the value changes, those components draw again.

Good uses for context: the logged in user, the colour theme, the language. Things that many components need and that change rarely.

> Warning: Context is not a replacement for props. If only a child and a grandchild need a value, plain props are clearer.

### Context and a reducer together

A common pattern keeps the state with `useReducer` and shares both `state` and `dispatch` through context. Every component can then read the events and dispatch actions without props. You will do this in the project lesson.

## Custom hooks

A **custom hook** is a function whose name starts with `use` and that calls other hooks. It lets you reuse logic, not JSX.

```jsx
import { useState, useEffect } from "react";

function useLocalStorage(key, startValue) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : startValue;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

function Notes() {
  const [note, setNote] = useLocalStorage("note", "");
  return <textarea value={note} onChange={(e) => setNote(e.target.value)} />;
}
```

```text
(type "Bring laptop", reload the page) the textarea still shows: Bring laptop
```

Explanation:

- `useLocalStorage` works like `useState` but also saves in the browser. `localStorage` is a small storage in the browser that survives reloads. It stores only text, so we use `JSON.stringify` and `JSON.parse`.
- `useState(() => ...)` gives a function. React runs it only on the first draw. This is called lazy initial state.
- The effect saves every time `value` changes.
- It returns an array, like `useState`, so the caller can name the pieces.

Rules of hooks, for all hooks:

- Call hooks only at the top level of a component or custom hook. Never inside `if`, loops or nested functions.
- Call hooks only from components or other hooks.
- A custom hook name must start with `use`, so the tools can check these rules.

Each component that calls a custom hook gets its own separate state. Hooks share logic, not data. To share data, use lifted state or context.

## Which one to use

- State used by one component only: `useState` in that component.
- Two or more components need the same value: lift the state to the common parent.
- Many actions change the same state, or the logic is complex: `useReducer`.
- Many components at different depths need it, and it rarely changes: `useContext`.
- The same stateful logic repeats in several components: a custom hook.

Start simple. Move to a bigger tool only when the simple one hurts.

## Common mistakes

- You change state inside the reducer: `state.push(x); return state;`. React sees the same object and does not update the screen. Return a new array or object.
- `useContext` returns `undefined` and destructuring fails with `Cannot destructure property 'theme' of ... as it is undefined`. The component is outside the provider. Wrap the app.
- You call a hook in a condition: `if (x) { useState(0) }`. The error is `React Hook "useState" is called conditionally`. Move it to the top.
- You put everything in context, so the whole app redraws on every small change. Keep context for data that is truly global.

## Try it

In your Vite project build a small shopping counter with `useReducer`. The state is a number. Actions: `"increase"`, `"decrease"` (never below 0) and `"reset"`. Show the number and three buttons. Expected: Increase adds 1, Decrease stops at 0, Reset goes back to 0. Then move the state into a `CounterProvider` with context and show the number in a separate `Header` component that has no props.

## Exercises

1. Lift state up: two inputs for "first name" and "last name" in separate components, and a third component that shows the full name.
2. Add an action `"toggleDone"` to a todo reducer that flips a `done` field of one item by id.
3. Write a custom hook `useToggle(start)` that returns `[value, toggle]`. Use it in two components for a menu and a dark mode switch.

## Quick check

- What is lifting state up? Answer: Moving state to the closest common parent so that several children can use it through props.
- What does `dispatch` do? Answer: It sends an action to the reducer, which returns the new state.
- Do two components that call the same custom hook share state? Answer: No. Each call has its own state. Hooks share logic, not data.

## Recap

- Lift state to the closest common parent and pass it down with props and handler functions.
- `useReducer` keeps all state changes in one pure function that handles actions.
- Context shares a value with any depth of children, with no prop drilling.
- A custom hook is a `use` function that reuses logic made of other hooks.
- Follow the rules of hooks: top level only, components and hooks only.
- Choose the simplest tool that fits, and upgrade when needed.
