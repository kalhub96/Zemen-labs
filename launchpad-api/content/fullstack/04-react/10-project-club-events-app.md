---
title: Project Club Events app
minutes: 45
---
Now you put everything together. You will build a Club Events app where members can see a list of events, add a new event with a form, filter by category and delete events. You will also build it for production. You will use components, props, state, lists, forms and `useReducer` from the earlier lessons.

## Step 1: Create the project and plan

Make a Vite project (Vite is the tool that runs and builds your React app).

```bash
npm create vite@latest club-events -- --template react
cd club-events
npm install
npm run dev
```

Open the address that the last command prints, usually `http://localhost:5173`. Plan first. The screen has four parts:

- A form to add an event.
- A filter to choose a category.
- A list of events.
- An event card with a delete button.

The state lives in `App`, because the form, the filter and the list all depend on it. Create this folder structure inside `src`:

```text
src/
  main.jsx
  App.jsx
  App.css
  eventsReducer.js
  components/
    EventForm.jsx
    FilterBar.jsx
    EventList.jsx
    EventCard.jsx
```

Rules for the structure: one component per file, the file name equals the component name, components go in `components`, and logic that is not JSX goes in plain `.js` files.

> Note: `main.jsx` is made by Vite. It already shows `App` on the page. You will not change it.

## Step 2: The reducer

All changes to the list go in one place. Create `src/eventsReducer.js`:

```jsx
export function eventsReducer(state, action) {
  switch (action.type) {
    case "add":
      return [...state, action.event];
    case "delete":
      return state.filter((e) => e.id !== action.id);
    default:
      throw new Error("Unknown action: " + action.type);
  }
}

export const startEvents = [
  { id: 1, title: "Hackathon", date: "2026-03-08", category: "workshop" },
  { id: 2, title: "Quiz night", date: "2026-03-22", category: "social" },
];
```

`export` makes the function available to other files. The array gives us two events to see on the first run. The reducer has two actions, `add` and `delete`, as in lesson 9.

## Step 3: The card and the list

`EventCard` shows one event and a delete button. It does not own any data. It receives props.

```jsx
function EventCard({ event, onDelete }) {
  return (
    <li className="card">
      <strong>{event.title}</strong>
      <span>{event.date} ({event.category})</span>
      <button onClick={() => onDelete(event.id)}>Delete</button>
    </li>
  );
}

export default EventCard;
```

`EventList` decides between an empty message and the list:

```jsx
import EventCard from "./EventCard";

function EventList({ events, onDelete }) {
  if (events.length === 0) {
    return <p>No events to show.</p>;
  }
  return (
    <ul className="list">
      {events.map((e) => (
        <EventCard key={e.id} event={e} onDelete={onDelete} />
      ))}
    </ul>
  );
}

export default EventList;
```

Both files are small and each does one job. The `key` is on `EventCard` inside `map`, as lesson 6 taught.

## Step 4: The filter

The filter is a controlled select. The parent owns the value.

```jsx
function FilterBar({ category, onChange }) {
  return (
    <label>
      Show:{" "}
      <select value={category} onChange={(e) => onChange(e.target.value)}>
        <option value="all">All</option>
        <option value="workshop">Workshop</option>
        <option value="talk">Talk</option>
        <option value="social">Social</option>
      </select>
    </label>
  );
}

export default FilterBar;
```

## Step 5: The add form

The form keeps its own draft in state, since no one else needs the draft until it is saved. When it is valid it calls `onAdd` with a complete event.

```jsx
import { useState } from "react";

const emptyForm = { title: "", date: "", category: "workshop" };

function EventForm({ onAdd }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (form.title.trim().length < 3) found.title = "Title needs at least 3 letters";
    if (form.date === "") found.date = "Pick a date";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onAdd({ id: Date.now(), ...form, title: form.title.trim() });
    setForm(emptyForm);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" placeholder="Title" value={form.title} onChange={handleChange} />
      {errors.title && <p className="error">{errors.title}</p>}
      <input name="date" type="date" value={form.date} onChange={handleChange} />
      {errors.date && <p className="error">{errors.date}</p>}
      <select name="category" value={form.category} onChange={handleChange}>
        <option value="workshop">Workshop</option>
        <option value="talk">Talk</option>
        <option value="social">Social</option>
      </select>
      <button type="submit">Add event</button>
    </form>
  );
}

export default EventForm;
```

This is the pattern of lesson 7: one state object, one handler, a validation step and a reset. `Date.now()` gives the number of milliseconds since 1970, which is unique enough as an id for this small app. A real app gets ids from the server.

## Step 6: Put it together in App

```jsx
import { useReducer, useState } from "react";
import { eventsReducer, startEvents } from "./eventsReducer";
import EventForm from "./components/EventForm";
import FilterBar from "./components/FilterBar";
import EventList from "./components/EventList";
import "./App.css";

function App() {
  const [events, dispatch] = useReducer(eventsReducer, startEvents);
  const [category, setCategory] = useState("all");

  const shown =
    category === "all" ? events : events.filter((e) => e.category === category);

  return (
    <main>
      <h1>Club Events</h1>
      <EventForm onAdd={(event) => dispatch({ type: "add", event })} />
      <FilterBar category={category} onChange={setCategory} />
      <EventList
        events={shown}
        onDelete={(id) => dispatch({ type: "delete", id })}
      />
    </main>
  );
}

export default App;
```

```text
Club Events
[form]
Show: All
Hackathon 2026-03-08 (workshop)  Delete
Quiz night 2026-03-22 (social)   Delete
```

Notice:

- `events` is the real data. `shown` is calculated from `events` and `category` during drawing. It is not stored in state, because it can always be calculated (lesson 8, "when not to use an effect").
- Props go down, and handlers such as `onAdd` and `onDelete` carry actions up.
- Choose "Social" and only Quiz night stays. Delete it and the list says "No events to show." Choose "All" and Hackathon is still there.

Add a few lines to `src/App.css` so it looks neat:

```css
main { max-width: 36rem; margin: 2rem auto; font-family: sans-serif; }
form { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1rem; }
.list { list-style: none; padding: 0; }
.card { display: flex; gap: 1rem; padding: 0.5rem; border-bottom: 1px solid #ddd; }
.error { color: crimson; width: 100%; margin: 0; }
```

## Step 7: Build for production

`npm run dev` is for working. To publish, make the optimised files:

```bash
npm run build
npm run preview
```

```text
vite v7.x building for production...
dist/index.html
dist/assets/index-xxxxxxxx.css
dist/assets/index-xxxxxxxx.js
built in 1.2s
```

The numbers in your output will differ. Explanation:

- `npm run build` makes a folder `dist`. It holds plain HTML, CSS and JavaScript, joined and made smaller.
- `npm run preview` serves `dist` locally so you can test the real build.
- To publish, upload the contents of `dist` to any static host. Do not upload `src` or `node_modules`.

## Common mistakes

- Import error `Failed to resolve import "./components/EventForm"`. The path or file name has a different spelling or capital letters. File names are case sensitive on most servers.
- You forget `export default` and see `does not provide an export named 'default'`. Add it at the bottom of the file.
- The page after deployment is empty and the console shows 404 for the script files. The site is in a sub folder, so set `base` in `vite.config.js` to the folder path.
- Deleting removes the wrong item, or two items show the same text. You used the index as key or an id that repeats. Use the unique `id`.

## Try it

Type the whole project from the steps. Check that these work: the list shows two events, an empty title shows an error, a valid event appears at the end, the filter hides other categories, Delete removes an event and the empty message appears when nothing is left. Then run `npm run build` and `npm run preview`, and confirm it behaves the same.

## Exercises

1. Show a count under the heading such as "2 events", based on `shown.length`.
2. Add a text search box that filters by title, in addition to the category filter. Both filters must work together.
3. Save the events in `localStorage` with the `useLocalStorage` hook from lesson 9, so they stay after a reload. Add a "Clear all" button with a new reducer action.

## Quick check

- Why is `shown` not kept in state? Answer: It can be calculated from `events` and `category`, so storing it would only create a second copy that could go out of date.
- Where does the form's draft live, and why? Answer: In `EventForm`, because only that component needs it until the event is saved.
- What does `npm run build` produce? Answer: A `dist` folder with optimised HTML, CSS and JavaScript ready to upload.

## Recap

- Plan the screen first, decide where each piece of state lives, then split into small components.
- The parent owns shared state and passes data and handlers down as props.
- `useReducer` keeps the add and delete rules in one place.
- Calculate values such as the filtered list while drawing, do not store them.
- `npm run build` makes the `dist` folder that you publish.

## Next steps

- Load events from a server with `fetch` and `useEffect`, using your Node.js API.
- Learn React Router for several pages, such as a page for one event.
- Learn TypeScript, which is the next course, to catch wrong props before running the code.
- Put the project on GitHub and deploy it to a free static host.
