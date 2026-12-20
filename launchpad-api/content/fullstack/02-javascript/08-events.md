---
title: Events
minutes: 22
---
An event is something that happens on the page: a click, a key press, a form being sent. In this lesson you will make the page react to the user.

## Listening for events

You attach a function, called an **event listener** or **handler**, to an element:

```js
const button = document.querySelector("#btn");
button.addEventListener("click", () => {
  console.log("Clicked!");
});
```

`addEventListener` takes the event name and the function to run. Common event names: `click`, `input`, `change`, `submit`, `keydown`, `mouseover`.

## The event object

The browser passes an **event object** to your function. It holds details:

```js
input.addEventListener("input", (event) => {
  console.log(event.target.value);
});
```

`event.target` is the element that caused the event. For inputs, `.value` is the current text. The `input` event fires on every key stroke.

## Forms and preventDefault

When a form is submitted, the browser normally reloads the page. To handle it yourself, stop that default behavior:

```js
form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Name:", nameInput.value);
});
```

> Tip: If your page reloads and your console messages disappear, you probably forgot `event.preventDefault()`.

## Keeping state

A common pattern: keep data in a variable, change it in an event, then update the page.

```js
let count = 0;
button.addEventListener("click", () => {
  count++;
  display.textContent = count;
});
```

## Event delegation

If you have many items, such as a list that grows, add one listener to the parent. Clicks on children bubble up to it:

```js
list.addEventListener("click", (event) => {
  if (event.target.matches("li")) {
    event.target.classList.toggle("done");
  }
});
```

This also works for items added later, which is useful in a todo list.

## Run it

Click the button, type in the box and submit the form.

```live
<button id="btn">Clicked 0 times</button>
<form id="f">
  <input id="name" placeholder="Your name" required>
  <button type="submit">Greet</button>
</form>
<p id="out"></p>
<script>
  let count = 0;
  const btn = document.querySelector("#btn");
  btn.addEventListener("click", () => {
    count++;
    btn.textContent = `Clicked ${count} times`;
  });
  document.querySelector("#f").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.querySelector("#name").value;
    document.querySelector("#out").textContent = `Hello, ${name}!`;
    console.log("greeted", name);
  });
</script>
```

## Try it

Add a second button that resets the counter to 0. Then add an `input` listener on the name field that shows how many characters were typed, in a new paragraph, as the user types.

## Recap

- `addEventListener(eventName, handler)` runs code when something happens.
- The handler receives an event object with `target` and more.
- Use `preventDefault()` on form submit to stop the page reload.
- Keep data in variables and update the page from them.
- Delegation uses one listener on a parent for many children.
