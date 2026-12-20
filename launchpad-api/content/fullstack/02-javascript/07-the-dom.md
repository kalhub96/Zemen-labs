---
title: The DOM
minutes: 22
---
JavaScript becomes exciting when it changes the page. The page that JavaScript sees is called the DOM. In this lesson you will find elements and change their text, style and content.

## What is the DOM

The **DOM** (Document Object Model) is the browser's live copy of your HTML, shaped like a tree of objects. Every element is an object that your script can read and change. The starting point is the global object `document`.

## Finding elements

```js
const title = document.querySelector("h1");
const items = document.querySelectorAll(".item");
const box = document.getElementById("box");
```

- `querySelector` takes a CSS selector and returns the first match, or `null`.
- `querySelectorAll` returns all matches in a list that you can loop with `for...of`.

> Warning: If you see `Cannot read properties of null`, your selector found nothing. Check the spelling, and make sure the script runs after the element exists. Put your `<script>` at the end of the body.

## Changing text and style

```js
title.textContent = "New title";
title.style.color = "tomato";
title.classList.add("highlight");
title.classList.toggle("dark");
```

- `textContent` sets plain text. It is safe.
- `style.property` sets inline CSS. Names with hyphens become camelCase: `backgroundColor`.
- `classList` adds, removes and toggles CSS classes. This is usually better than setting styles directly.

`innerHTML` sets HTML from a string. Avoid it with text that comes from users, because it can run harmful code. Prefer `textContent` and `createElement`.

## Creating elements

```js
const li = document.createElement("li");
li.textContent = "Coffee";
document.querySelector("ul").append(li);
```

Steps: create, fill, attach. Use `remove()` to delete an element: `li.remove()`.

## Reading and setting attributes

```js
const link = document.querySelector("a");
link.setAttribute("href", "https://developer.mozilla.org");
console.log(link.getAttribute("href"));
```

## Run it

This script builds a menu list from an array. Change the array and run again.

```live
<h2 id="title">Cafe menu</h2>
<ul id="menu"></ul>
<script>
  const items = ["Macchiato", "Tea", "Sambusa"];
  const list = document.querySelector("#menu");
  for (const name of items) {
    const li = document.createElement("li");
    li.textContent = name;
    list.append(li);
  }
  const title = document.querySelector("#title");
  title.style.color = "darkgreen";
  console.log("Added", list.children.length, "items");
</script>
```

## Try it

1. Add `"Juice"` to the array.
2. Make every list item that has a name longer than 5 letters bold: inside the loop add `li.style.fontWeight = "bold"` after an `if`.
3. Change the title text with `textContent` to include the number of items.

## Recap

- The DOM is a tree of objects that JavaScript can read and change.
- Find elements with `querySelector` and `querySelectorAll`.
- Change them with `textContent`, `classList` and `style`.
- Create with `createElement`, attach with `append`, and delete with `remove`.
- Run your script after the HTML it uses, and prefer `textContent` over `innerHTML`.
