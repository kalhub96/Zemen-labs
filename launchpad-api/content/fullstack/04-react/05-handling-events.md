---
title: Handling events
minutes: 30
---
Events are things the user does: clicking a button, typing in a field, sending a form. React lets you attach a function to an event right in the JSX. After this lesson you will handle clicks, typing and form submission, and pass extra data to your handlers.

## Adding an event handler

An **event handler** is a function that runs when an event happens. In JSX you give it as an attribute whose name starts with `on` and is written in camelCase.

```jsx
import { useState } from "react";

function LikeButton() {
  const [likes, setLikes] = useState(0);

  function handleClick() {
    setLikes(likes + 1);
  }

  return <button onClick={handleClick}>Likes: {likes}</button>;
}
```

```text
Likes: 0
(after a click) Likes: 1
```

Compare with plain HTML, where you write `onclick="handleClick()"` as a string. In React you pass the function itself inside braces. The naming convention is `handleSomething`.

Common event attributes:

- `onClick`: the element was clicked.
- `onChange`: the value of an input changed (fires on every keystroke in React).
- `onSubmit`: a form was submitted.
- `onInput`: text was entered.
- `onKeyDown` and `onKeyUp`: a key was pressed or released.
- `onMouseEnter` and `onMouseLeave`: the pointer moved onto or off an element.
- `onFocus` and `onBlur`: an input got or lost focus.

### The most common mistake: calling the function

```jsx
<button onClick={handleClick()}>Wrong</button>
<button onClick={handleClick}>Right</button>
```

With the parentheses, the function runs while React draws the page, not when the user clicks. If that function sets state, you get the error `Too many re-renders`. Pass the function without calling it. React will call it on the click.

### Inline handlers

For short code you can write an arrow function directly:

```jsx
<button onClick={() => setLikes(likes + 1)}>Like</button>
```

The arrow function is created in the JSX and called on the click. Use a named function when the code is longer than one line.

## The event object

React gives your handler one argument: the **event object**. It describes what happened.

```jsx
function Demo() {
  function handleClick(event) {
    console.log(event.type);
    console.log(event.target.tagName);
  }

  return <button onClick={handleClick}>Press me</button>;
}
```

```text
click
BUTTON
```

Useful properties:

- `event.type`: the name of the event, such as `"click"`.
- `event.target`: the element that caused the event.
- `event.target.value`: the current text of an input.
- `event.target.checked`: whether a checkbox is ticked.
- `event.key`: the key name on keyboard events, such as `"Enter"`.
- `event.preventDefault()`: stop the browser's default action.
- `event.stopPropagation()`: stop the event from reaching parent elements.

### Reading an input with onChange

```jsx
function NameBox() {
  const [name, setName] = useState("");

  return (
    <div>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <p>Hello, {name}</p>
    </div>
  );
}
```

```text
(type "Abel") Hello, Abel
```

Each key press fires `onChange`. The handler reads `e.target.value` and stores it in state. Then the paragraph shows the new text. The `value={name}` line makes the input show the state. You will study this pattern fully in lesson 7.

### Keyboard events

```jsx
<input
  onKeyDown={(e) => {
    if (e.key === "Enter") {
      console.log("Enter pressed");
    }
  }}
/>
```

## Passing arguments to handlers

Often you need to tell the handler which item was clicked. You cannot write `onClick={remove(5)}` because that calls the function at once. Wrap the call in an arrow function:

```jsx
function MemberList() {
  const [members, setMembers] = useState([
    { id: 1, name: "Abel" },
    { id: 2, name: "Hana" },
    { id: 3, name: "Dawit" },
  ]);

  function removeMember(id) {
    setMembers(members.filter((m) => m.id !== id));
  }

  return (
    <ul>
      {members.map((m) => (
        <li key={m.id}>
          {m.name}
          <button onClick={() => removeMember(m.id)}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
```

```text
Abel Remove
Hana Remove
Dawit Remove
(click Remove next to Hana)
Abel Remove
Dawit Remove
```

The arrow function `() => removeMember(m.id)` does nothing until the click. Then it calls `removeMember` with the right id. The `map` and `key` parts are explained in lesson 6.

If you need both your argument and the event, use both:

```jsx
<button onClick={(e) => handle(m.id, e)}>Go</button>
```

## Events and child components

Events work only on built-in elements such as `button` and `input`. If you write `<Button onClick={...} />` with your own component, `onClick` is just a prop. It does nothing unless the component passes it on. This is how a child tells its parent that something happened:

```jsx
function AddButton({ onAdd }) {
  return <button onClick={onAdd}>Add member</button>;
}

function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Members: {count}</p>
      <AddButton onAdd={() => setCount(count + 1)} />
    </div>
  );
}
```

The parent owns the state and passes a function down as a prop. The child calls it. The usual naming is `onSomething` for the prop name and `handleSomething` for the function that you write. This pattern is the key to sharing data, which you will use in the project.

## Forms and preventDefault

When a form is submitted, the browser by default sends a request and reloads the page. A React app must stay on the page. Call `event.preventDefault()` at the start of the submit handler.

```jsx
function Subscribe() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setMessage("Thanks, " + email);
    setEmail("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit">Subscribe</button>
      <p>{message}</p>
    </form>
  );
}
```

```text
(type abel@mail.com and press Enter or click the button)
Thanks, abel@mail.com
```

Notes:

- Use `onSubmit` on the `form`, not `onClick` on the button. Then pressing Enter in the input also works.
- A button inside a form submits it by default. Use `type="button"` for buttons that should not submit.
- `setEmail("")` clears the field after sending.

### Other default actions

`preventDefault` is also used on links when you want to run your own code instead of opening the address: `<a href="/x" onClick={(e) => e.preventDefault()}>`.

## The same idea in plain JavaScript

The browser event object works the same way in plain JavaScript, and React wraps it. Try this block and look at the console.

```live
<form id="f">
  <input id="email" placeholder="Your email">
  <button type="submit">Subscribe</button>
</form>
<p id="msg"></p>
<script>
  document.querySelector("#f").addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.querySelector("#email").value;
    document.querySelector("#msg").textContent = "Thanks, " + email;
    console.log("type:", event.type);
  });
</script>
```

Without `event.preventDefault()` the page would reload and the message would disappear at once.

> Tip: If your page flashes and your state is lost after you press a button in a form, you forgot `preventDefault`.

## Common mistakes

- `onClick={handleClick()}` runs the function during drawing. The symptom is `Too many re-renders` or an action that happens when the page loads. Write `onClick={handleClick}`.
- `onclick` or `onclick="..."` in lowercase. React ignores it and warns `Invalid event handler property`. Use `onClick` with braces.
- Reading `e.target.value` in the wrong place gives `undefined`. For an input, the handler must be on the input itself, not on a parent.
- A button inside a form reloads the page. Add `e.preventDefault()` in the submit handler, or give a non submit button `type="button"`.

## Try it

In your Vite project add this component and show it in `App`:

```jsx
import { useState } from "react";

function Greeter() {
  const [name, setName] = useState("");
  const [greeting, setGreeting] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setGreeting("Welcome, " + name + "!");
    setName("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button>Greet</button>
      <p>{greeting}</p>
    </form>
  );
}

export default Greeter;
```

Type your name and press Enter. You should see "Welcome, your name!" and the input should empty itself. The page must not reload.

## Exercises

1. Make a button that toggles the text "ON" and "OFF" each time it is clicked.
2. Make an input and a paragraph that shows how many characters you have typed, using `onChange` and `.length`.
3. Show a list of three drinks, each with a "Choose" button. When a button is clicked, show "You chose: name" above the list. Pass the drink name as an argument.

## Quick check

- Why is `onClick={save()}` wrong? Answer: It calls `save` while rendering instead of on click. Use `onClick={save}` or `onClick={() => save()}`.
- How do you read the text of an input in a handler? Answer: With `event.target.value`.
- What does `event.preventDefault()` do in a submit handler? Answer: It stops the browser from reloading the page so your code can handle the form.

## Recap

- Attach handlers with camelCase attributes such as `onClick`, `onChange` and `onSubmit`.
- Pass the function itself. Do not call it in the attribute.
- The event object gives you `target`, `key`, `preventDefault` and more.
- Use an arrow function to pass arguments, such as `() => removeMember(m.id)`.
- Child components receive handlers as props and call them to tell the parent.
- Call `preventDefault()` in submit handlers to stop the page reload.
