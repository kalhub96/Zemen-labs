---
title: What React is and your first project
minutes: 30
---
React is a JavaScript library for building user interfaces. You describe what the screen should look like, and React keeps the screen up to date when your data changes. In this lesson you will create a React project with Vite, understand every file in it, and run it in your browser.

## Why React exists

In the JavaScript course you changed the page by hand. You found an element with `querySelector`, then changed its text, then added or removed other elements. This works for small pages. In a big app with many buttons, lists and forms, it becomes hard to keep the page and the data in agreement.

React changes the way you think. You do not say "find the counter and change its text". You say "the counter shows the value of `count`". When `count` changes, React updates the page for you. This style is called **declarative** programming: you declare the result, and the library does the steps.

React has three main ideas:

- **Components**: small reusable pieces of the interface, such as a button, a menu card or a whole page.
- **State**: data that can change over time. When state changes, the component draws itself again.
- **Props**: values that a parent component passes to a child component.

Here is the same idea in plain JavaScript. The page is drawn from data by one function, and we call that function again whenever the data changes. React automates this pattern.

```live
<p id="out"></p>
<button id="btn">Add one</button>
<script>
  let count = 0;
  function render() {
    document.querySelector("#out").textContent = "Count: " + count;
  }
  document.querySelector("#btn").addEventListener("click", () => {
    count = count + 1;
    render();
  });
  render();
  console.log("Drawn from data");
</script>
```

The `render` function builds the screen from `count`. The click handler changes the data and calls `render` again. In React you will not call `render` yourself. React calls your component for you.

> Note: React is a library, not a full framework. It handles the user interface. For other jobs, such as routing between pages, you add other tools.

## What you need first

You need three things on your computer:

- **Node.js** version 20 or newer. Node runs JavaScript outside the browser and gives you the `npm` command.
- **A code editor**, for example Visual Studio Code.
- **A terminal**. In VS Code, open it with Ctrl and the backtick key.

Check that Node is installed:

```bash
node --version
npm --version
```

```text
v22.11.0
10.9.0
```

Your numbers may be different. If you see "command not found", install Node from the official website nodejs.org and open a new terminal.

## Create a project with Vite

**Vite** (say "veet", French for fast) is a tool that creates a project and runs a development server. The **development server** shows your app in the browser and reloads it every time you save a file.

Run this command in the folder where you keep your projects:

```bash
npm create vite@latest club-app
```

Vite asks questions. Use the arrow keys and Enter:

1. Select a framework: choose `React`.
2. Select a variant: choose `JavaScript`.

If the tool asks about extra options, choose `No`. If it asks "Install with npm and start now?", you can choose `No` and run the steps yourself, as below.

Then move into the folder, install the packages, and start the server:

```bash
cd club-app
npm install
npm run dev
```

```text
  VITE v7.0.0  ready in 320 ms

  Local:   http://localhost:5173/
```

Open the address `http://localhost:5173/` in your browser. You will see the Vite and React logos and a button that counts clicks. Your first React app is running.

> Tip: Keep the terminal open while you work. Press Ctrl and C in the terminal to stop the server. Run `npm run dev` again to start it.

> Note: The version number printed by Vite will be different on your machine. This is normal.

## Tour of the project files

Open the folder `club-app` in your editor. You will see this:

```text
club-app/
  node_modules/
  public/
  src/
    assets/
    App.css
    App.jsx
    index.css
    main.jsx
  .gitignore
  eslint.config.js
  index.html
  package.json
  vite.config.js
```

Here is what each part does:

- `node_modules/` holds the packages that `npm install` downloaded. It is large. Never edit it and never put it in Git.
- `public/` holds files that are served as they are, such as the icon.
- `src/` is your source code. You will work here almost all the time.
- `index.html` is the single HTML page of your app.
- `package.json` lists the project name, the packages it needs and the scripts you can run.
- `vite.config.js` holds the Vite settings. You rarely change it.
- `eslint.config.js` holds rules for a tool that finds mistakes in code.
- `.gitignore` tells Git which files to skip, such as `node_modules`.

### index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>club-app</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

The page is almost empty. It has one `div` with the id `root`. React will fill this `div` with your interface. The script line loads `src/main.jsx`, which starts React.

### src/main.jsx

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Line by line:

- `import { StrictMode } from "react"` loads a helper from the React package. `StrictMode` helps you find mistakes while you develop. It does nothing in the final build.
- `createRoot` comes from `react-dom/client`. React DOM is the part of React that talks to the browser page.
- `import App from "./App.jsx"` loads your main component.
- `createRoot(document.getElementById("root"))` tells React: "this `div` is yours".
- `.render(...)` draws the `App` component inside it.

You will usually not change this file.

### src/App.jsx

```jsx
import { useState } from "react";
import "./App.css";

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <h1>Vite + React</h1>
      <button onClick={() => setCount(count + 1)}>
        count is {count}
      </button>
    </>
  );
}

export default App;
```

This is a **component**: a JavaScript function that returns what to show. The part that looks like HTML is called **JSX**. You will study JSX in the next lesson and state in lesson 4. For now, notice that clicking the button adds one to `count` and the text changes.

> Tip: The default file is longer than this and includes logos. The code above keeps only the important parts. You may keep the original or replace it.

## Your first edit

Replace everything in `src/App.jsx` with a clean start:

```jsx
function App() {
  return (
    <div>
      <h1>Club Events</h1>
      <p>Welcome to the Computer Science Club.</p>
    </div>
  );
}

export default App;
```

Save the file. The browser updates by itself without a full reload. This is called **hot module replacement**.

You can delete the logo files in `src/assets/` and the contents of `src/App.css` if you want a clean project. If you delete a file that is still imported, Vite shows an error page that names the missing file. Remove the import line or restore the file.

### The npm scripts

Open `package.json`. The `scripts` part looks like this:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  }
}
```

- `npm run dev` starts the development server.
- `npm run build` makes a small, fast version of your app in a `dist` folder, ready to publish.
- `npm run lint` checks your code for common mistakes.
- `npm run preview` serves the built version so you can test it.

## Common mistakes

- You run `npm run dev` and see `Missing script: "dev"`. You are in the wrong folder. Use `cd club-app` first, then run it again.
- The browser shows a blank white page. Press F12 and open the Console. A red error shows the cause, often a typo in `App.jsx` or a wrong import path.
- You see `Failed to resolve import "./App.jsx"`. The file name or its capital letters are wrong. File names are case sensitive in many systems.
- The page does not update after you save. Check that the terminal still runs the dev server and that you saved the file.

## Try it

On your own machine:

1. Create the project with `npm create vite@latest club-app` and choose React and JavaScript.
2. Run `npm install` and then `npm run dev`.
3. Replace `App.jsx` with the clean version above.
4. Change the `h1` text to the name of your own club and save.

You should see your new heading in the browser right after saving, with no manual reload.

## Exercises

1. Add a second `p` line to `App.jsx` that shows the name of your university. Save and check the browser.
2. Open `index.html` and change the `title` tag. Look at the browser tab to see the change.
3. Stop the server, run `npm run build`, and look at the new `dist` folder. List the files you find inside it.

## Quick check

- What does React do when data changes? Answer: It runs the component again and updates only the parts of the page that changed.
- Which file starts React and attaches it to the page? Answer: `src/main.jsx`, which renders `App` into the `div` with the id `root`.
- Which command starts the development server? Answer: `npm run dev`.

## Recap

- React is a library for building interfaces from components, state and props.
- You describe the result, and React updates the page when data changes.
- Vite creates the project and runs a fast development server with `npm run dev`.
- `index.html` has an empty `root` div, `main.jsx` starts React, and `App.jsx` is your first component.
- Your own code lives in `src/`, and `npm run build` prepares the app for publishing.
