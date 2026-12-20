---
title: Modules and a todo list project
minutes: 40
---
As programs grow, one big file becomes hard to manage. Modules let you split code into files that import each other. In this final lesson you will learn modules and then finish with a working todo list that uses everything from the course.

## Modules

A **module** is a JavaScript file that shares some of its code with other files. Mark what to share with `export`:

```js
// math.js
export const TAX = 0.15;
export function addTax(amount) {
  return amount * (1 + TAX);
}
export default function greet(name) {
  return `Hello, ${name}`;
}
```

Use it in another file with `import`:

```js
// app.js
import greet, { addTax, TAX } from "./math.js";
console.log(greet("Hana"), addTax(100), TAX);
```

- Named exports are imported with braces and the same name.
- Each file may have one default export, imported without braces.
- The path starts with `./` for a file in the same folder, and the `.js` ending is needed in the browser.

In an HTML page, load the entry file as a module:

```html
<script type="module" src="app.js"></script>
```

> Note: Modules need a web server, not a double click on the file, because browsers block module imports from local files. A simple tool such as the Live Server extension in VS Code works. Our live editor has one file only, so the project below is a single script. In a real project you would split it into `store.js` for data and `ui.js` for drawing.

## The todo list project

A todo app needs: a list of tasks in an array, a form to add a task, a button to mark done, a button to delete, and a function that draws the list. The key idea is to keep the data in one array and redraw from it every time it changes.

Read the code first, then run it.

```live
<form id="f"><input id="t" placeholder="New task" required> <button>Add</button></form>
<ul id="list"></ul>
<p id="count"></p><script>
  let todos = [{ id: 1, text: "Learn JavaScript", done: false }];
  let nextId = 2;
  const list = document.querySelector("#list");
  function render() {
    list.innerHTML = "";
    for (const todo of todos) {
      const li = document.createElement("li");
      li.textContent = todo.text + " ";
      li.style.textDecoration = todo.done ? "line-through" : "none";
      li.dataset.id = todo.id;
      li.append(Object.assign(document.createElement("button"), { textContent: "x" }));
      list.append(li);
    }
    const left = todos.filter((t) => !t.done).length;
    document.querySelector("#count").textContent = left + " tasks left";
  }
  list.addEventListener("click", (e) => {
    const id = Number(e.target.closest("li").dataset.id);
    if (e.target.tagName === "BUTTON") todos = todos.filter((t) => t.id !== id);
    else todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    render();
  });
  document.querySelector("#f").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.querySelector("#t");
    todos.push({ id: nextId++, text: input.value, done: false }); input.value = "";
    render();
  });
  render();
</script>
```

## How it works

- `todos` is the single source of truth. Each task is an object with `id`, `text` and `done`.
- `render()` clears the list and draws every task. It also counts tasks that are not done with `filter`.
- One click listener on the list uses delegation. Clicking the x button removes the task with `filter`. Clicking elsewhere on the row toggles `done` using `map` and spread.
- The form listener uses `preventDefault`, adds an object, and calls `render()`.

Every part is something you learned: arrays, objects, functions, the DOM and events.

## Try it

Extend the project on your own:

1. Stop empty tasks: trim the text with `input.value.trim()` and skip if it is empty.
2. Save the tasks so a reload keeps them: use `localStorage.setItem("todos", JSON.stringify(todos))` after each change, and load them at the start with `JSON.parse`.
3. Add a "Clear done" button that keeps only the tasks where `done` is false.

## Recap

- Modules split code across files with `export` and `import`.
- Named exports use braces, and a default export does not.
- Browsers need a server to load modules, and `type="module"` on the script tag.
- Keep data in one place and redraw the page from it after each change.
- You now know the core of JavaScript, and the next course teaches Git and GitHub to manage your code.
