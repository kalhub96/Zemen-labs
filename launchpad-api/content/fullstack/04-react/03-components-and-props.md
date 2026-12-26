---
title: Components and props
minutes: 30
---
A component is a reusable piece of the screen, written as a JavaScript function. Props are the inputs you give to a component, like arguments to a function. After this lesson you will split a page into components and customise each one with props.

## Function components

A **component** is a function that returns JSX. Here is one:

```jsx
function Welcome() {
  return <h2>Welcome to the club</h2>;
}
```

You use it like an HTML tag:

```jsx
function App() {
  return (
    <div>
      <Welcome />
      <Welcome />
    </div>
  );
}
```

```text
Welcome to the club
Welcome to the club
```

Each `<Welcome />` runs the function and shows what it returns. You write the component once and use it many times.

### Naming rules

- The name must start with a capital letter: `Welcome`, `EventCard`. React treats lowercase names such as `welcome` as normal HTML tags and shows nothing useful.
- Use PascalCase for multiple words: `MenuItem`, not `menuitem` or `menu_item`.
- Put one main component per file, and name the file like the component: `EventCard.jsx`.
- Define components at the top level of the file, never inside another component.

> Warning: If you write `<welcome />` you may see `The tag <welcome> is unrecognized in this browser`. Capitalise it: `<Welcome />`.

### Moving a component to its own file

Create `src/Welcome.jsx`:

```jsx
function Welcome() {
  return <h2>Welcome to the club</h2>;
}

export default Welcome;
```

Then import it where you need it:

```jsx
import Welcome from "./Welcome.jsx";
```

`export default` allows one main export per file. The import name can be anything, but use the same name as the component. The path starts with `./` for a file in the same folder. This is the same module system you used in the JavaScript course.

## Props

A component that always shows the same thing is not very useful. **Props** (short for properties) let a parent send data to a child. You write them like HTML attributes:

```jsx
function MenuItem(props) {
  return (
    <li>
      {props.name} costs {props.price} birr
    </li>
  );
}

function App() {
  return (
    <ul>
      <MenuItem name="Macchiato" price={25} />
      <MenuItem name="Tea" price={15} />
      <MenuItem name="Sambusa" price={10} />
    </ul>
  );
}
```

```text
Macchiato costs 25 birr
Tea costs 15 birr
Sambusa costs 10 birr
```

How it works:

- React collects all attributes into one object and passes it as the first argument of the function. Here `props` is `{ name: "Macchiato", price: 25 }`.
- Inside the component you read values with `props.name` and `props.price`.
- Text values can use quotes. Everything else, such as numbers, booleans, arrays and objects, needs braces. `price="25"` passes the text "25". `price={25}` passes the number 25.

### Destructuring props

Writing `props.` many times is tiring. Use **destructuring** (from the JavaScript course) in the parameter list:

```jsx
function MenuItem({ name, price }) {
  return (
    <li>
      {name} costs {price} birr
    </li>
  );
}
```

This is the style you will see in most React code. The curly braces in the parameter are not an object you pass. They pull the named properties out of `props`.

### Passing different kinds of values

```jsx
<Profile
  name="Selam"
  age={20}
  isMember={true}
  skills={["HTML", "CSS", "JS"]}
  address={{ city: "Addis Ababa", country: "Ethiopia" }}
  onJoin={() => console.log("joined")}
/>
```

You can pass strings, numbers, booleans, arrays, objects and functions. Passing functions is how a child tells its parent that something happened, and you will use it a lot from lesson 5.

For `true` you can write the attribute alone: `<Profile isMember />` is the same as `isMember={true}`.

### The spread syntax

If you already have an object with the right keys, spread it:

```jsx
const item = { name: "Tea", price: 15 };
<MenuItem {...item} />
```

This is the same as `<MenuItem name="Tea" price={15} />`.

## Default values

If a parent does not pass a prop, its value is `undefined`. Give it a default with `=` in the destructuring:

```jsx
function Badge({ level = "Bronze", points = 0 }) {
  return (
    <p>
      Level: {level}, Points: {points}
    </p>
  );
}

function App() {
  return (
    <>
      <Badge />
      <Badge level="Silver" points={120} />
    </>
  );
}
```

```text
Level: Bronze, Points: 0
Level: Silver, Points: 120
```

> Note: A default is used only when the value is `undefined`. If a parent passes `null` or `0`, the default is not used.

## Children

Whatever you put between the opening and closing tags of a component arrives in a special prop called `children`. This lets you make wrapper components.

```jsx
function Card({ title, children }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

function App() {
  return (
    <Card title="Next meeting">
      <p>Friday at 3 PM</p>
      <p>Room 204</p>
    </Card>
  );
}
```

`Card` gives the frame, and the parent decides the content inside. `children` can be text, elements, or other components. Layouts, modals and boxes are usually built this way.

## Components inside components

A real app is a tree of components. Each one does a small job.

```jsx
function EventCard({ title, date, place }) {
  return (
    <article>
      <h3>{title}</h3>
      <p>{date}</p>
      <p>{place}</p>
    </article>
  );
}

function EventList() {
  return (
    <section>
      <EventCard title="Hackathon" date="Mar 8" place="Lab 2" />
      <EventCard title="Git workshop" date="Mar 15" place="Room 101" />
    </section>
  );
}

function App() {
  return (
    <>
      <h1>Club Events</h1>
      <EventList />
    </>
  );
}
```

The tree is `App`, then `EventList`, then two `EventCard` items. Data flows down the tree through props. A good rule: if you copy and paste the same JSX twice, make a component.

## Props are read only

A component must never change its own props. Props belong to the parent.

```jsx
function Bad({ count }) {
  count = count + 1;
  return <p>{count}</p>;
}
```

Assigning to a destructured variable only changes your local copy, and changing an object inside props (`props.user.name = "x"`) changes the parent's data and causes bugs. Think of a component as a **pure function**: with the same props, it should always return the same JSX. If data must change over time, use state, which is the next lesson.

## The same idea in plain JavaScript

A component is like a function that builds a piece of the page from inputs. This live block makes three cards from one function with different arguments.

```live
<div id="root"></div>
<script>
  function eventCard({ title, date, place = "Main hall" }) {
    const el = document.createElement("article");
    el.textContent = title + " | " + date + " | " + place;
    return el;
  }
  const root = document.querySelector("#root");
  root.append(eventCard({ title: "Hackathon", date: "Mar 8", place: "Lab 2" }));
  root.append(eventCard({ title: "Quiz night", date: "Mar 22" }));
  console.log(root.children.length + " cards");
</script>
```

The second card has no `place`, so the default "Main hall" is used. Props with defaults in React work the same way.

## Common mistakes

- Nothing shows, or the browser says the tag is unrecognised. The component name is lowercase. Rename it with a capital letter.
- You see `undefined` or an empty gap. You passed a prop with one name and read it with another, such as `title` and `name`. Check the spelling on both sides.
- You write `function MenuItem(name, price)` and get strange values. Props arrive as one object. Use `({ name, price })` or `props.name`.
- Error `Objects are not valid as a React child`. You passed an object and displayed it directly. Show a property, such as `{address.city}`.

## Try it

In your Vite project create `src/EventCard.jsx`:

```jsx
function EventCard({ title, date, place = "Main hall" }) {
  return (
    <article>
      <h3>{title}</h3>
      <p>{date} at {place}</p>
    </article>
  );
}

export default EventCard;
```

In `App.jsx` import it and show three cards: one with all props, one without `place`, and one with a `Card` wrapper that uses `children`. You should see three cards. The second one must show "Main hall".

## Exercises

1. Make a `Greeting` component that takes `name` and shows "Hello, name". Use it three times with different names.
2. Make a `Badge` component with props `level` and `points`. Give both default values, and show it with and without props.
3. Make a `Box` component that wraps its `children` in a bordered `div`. Put an `EventCard` inside the box.

## Quick check

- What must a component name start with? Answer: A capital letter, such as `EventCard`.
- How does a child component read the values given by its parent? Answer: Through props, which arrive as one object in the first argument. Destructure it to use the names directly.
- Can a component change its props? Answer: No. Props are read only. Use state for data that changes.

## Recap

- A component is a function that starts with a capital letter and returns JSX.
- Props pass data from parent to child. Use braces for anything that is not plain text.
- Destructure props in the parameter list, and give defaults with `=`.
- `children` holds whatever is placed between a component's tags.
- Props are read only. Data flows down the tree, from parent to child.
