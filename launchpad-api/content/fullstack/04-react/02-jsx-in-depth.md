---
title: JSX in depth
minutes: 30
---
JSX is the HTML-like syntax you write inside JavaScript in React. It looks like HTML, but it is JavaScript underneath, and it has its own rules. After this lesson you will write JSX correctly, put JavaScript values inside it, and read its error messages.

## What JSX is

**JSX** stands for JavaScript XML. It lets you write the structure of the screen next to the logic that controls it.

```jsx
const heading = <h1>Welcome to the club</h1>;
```

The browser cannot read JSX. Vite converts it to normal JavaScript calls before the browser sees it. You do not need to know the converted form, but it helps to remember that each JSX tag becomes a JavaScript value. This means you can store JSX in a variable, return it from a function, or pass it around.

Files that contain JSX use the extension `.jsx`. Vite needs this to process them.

## Expressions in curly braces

Curly braces `{ }` open a window from JSX back into JavaScript. Anything inside the braces is evaluated, and the result is shown.

```jsx
function App() {
  const club = "Computer Science Club";
  const members = 42;
  const price = 15;

  return (
    <div>
      <h1>{club}</h1>
      <p>Members: {members}</p>
      <p>Fee for two: {price * 2} birr</p>
      <p>Name length: {club.length}</p>
      <p>Shout: {club.toUpperCase()}</p>
    </div>
  );
}
```

```text
Computer Science Club
Members: 42
Fee for two: 30 birr
Name length: 20
Shout: COMPUTER SCIENCE CLUB
```

The rule: braces accept any **expression**, which is code that produces a value. Variables, arithmetic, function calls and method calls are all expressions.

### What you cannot put in braces

Statements such as `if`, `for` and `const` are not expressions. This fails:

```jsx
<p>{if (members > 10) "big"}</p>
```

Use a ternary operator instead, which is an expression:

```jsx
<p>{members > 10 ? "big club" : "small club"}</p>
```

### What gets displayed

- Strings and numbers are shown as text.
- `true`, `false`, `null` and `undefined` show nothing. This is useful for conditions, as you will see in lesson 6.
- Arrays are shown item by item.
- Plain objects cannot be shown. `{student}` where `student` is an object gives the error `Objects are not valid as a React child`. Show a property instead, such as `{student.name}`.

> Warning: `Objects are not valid as a React child (found: object with keys {name, age})` means you put an object in braces. Show its properties one by one.

## Attributes

Attributes in JSX are written like HTML, with three differences.

### Text and expressions

Use quotes for fixed text. Use braces for values from JavaScript. Do not use both together.

```jsx
const photo = "/logo.png";
const label = "Club logo";

<img src={photo} alt={label} />
<img src="/logo.png" alt="Club logo" />
```

This is wrong: `<img src="{photo}" />`. The browser would look for a file named `{photo}`.

### Names are camelCase

JSX is JavaScript, and some HTML words are reserved in JavaScript. So a few names change:

- `class` becomes `className`.
- `for` becomes `htmlFor` (used on `label`).
- Most multiword attributes become camelCase: `tabindex` becomes `tabIndex`, `maxlength` becomes `maxLength`, `onclick` becomes `onClick`.

```jsx
<label htmlFor="email">Email</label>
<input id="email" className="field" type="email" maxLength={50} />
```

Attributes such as `aria-label` and `data-id` keep their hyphens.

> Tip: If you see the warning `Invalid DOM property 'class'. Did you mean 'className'?` in the console, you wrote `class`. Change it.

### Styles are objects

The `style` attribute does not take a string. It takes a JavaScript object, so you use two pairs of braces: the outer pair for JavaScript, the inner pair for the object.

```jsx
<p style={{ color: "darkgreen", fontSize: "20px", marginTop: 10 }}>
  Open today
</p>
```

CSS names with hyphens become camelCase: `font-size` becomes `fontSize`. Numbers get `px` added for most properties. For big projects, prefer CSS files and `className`.

### Boolean attributes

```jsx
<input type="checkbox" checked={true} readOnly />
<button disabled={members === 0}>Join</button>
```

Writing `readOnly` alone means `readOnly={true}`.

## One parent, fragments and closing tags

### Return one parent element

A component can return only one top-level element. This is wrong:

```jsx
return (
  <h1>Title</h1>
  <p>Text</p>
);
```

The error is `Adjacent JSX elements must be wrapped in an enclosing tag`. You can wrap both in a `div`, but that adds an extra element to the page. A **fragment** wraps them without adding anything:

```jsx
return (
  <>
    <h1>Title</h1>
    <p>Text</p>
  </>
);
```

`<>` and `</>` are the short fragment tags. The long form is `<Fragment>`, imported from React. You need it only when you give the fragment a `key`, which you will meet in lesson 6.

### Always close tags

HTML lets you write `<img>` and `<br>` without closing. JSX does not. Every tag must be closed. Tags with no content close themselves with a slash:

```jsx
<img src="a.png" alt="A" />
<input type="text" />
<br />
<hr />
```

You can also self close your own components: `<Menu />`.

### Parentheses after return

When JSX spans many lines, wrap it in parentheses after `return`. Without them, JavaScript ends the statement after the word `return` and your function returns `undefined`.

```jsx
function Title() {
  return (
    <h1>
      Hello
    </h1>
  );
}
```

## Comments, whitespace and text

Comments inside JSX need braces:

```jsx
return (
  <div>
    {/* This comment is not shown */}
    <p>Visible</p>
  </div>
);
```

Normal `//` comments work outside the JSX, in the JavaScript part of the function.

JSX removes extra spaces and line breaks between tags and text. These two lines show the same:

```jsx
<p>Hello     world</p>
<p>
  Hello world
</p>
```

To show a space between two expressions on one line, use `{" "}`. To show special characters, such as less than, write them in a string: `{"a < b"}`.

## JSX stored in variables

Because JSX is a value, you can build it ahead of time.

```jsx
function App() {
  const name = "Selam";
  const isLoggedIn = true;
  const greeting = isLoggedIn ? <h2>Welcome back, {name}</h2> : <h2>Please log in</h2>;

  return <div>{greeting}</div>;
}
```

```text
Welcome back, Selam
```

## Compare it with plain JavaScript

The next live block shows what JSX saves you. It builds the same small card with plain DOM code. In React you would write one JSX block instead of these steps.

```live
<div id="root"></div>
<script>
  const club = "Chess Club";
  const members = 18;
  const card = document.createElement("div");
  const h2 = document.createElement("h2");
  h2.textContent = club;
  const p = document.createElement("p");
  p.textContent = "Members: " + members;
  card.append(h2, p);
  document.querySelector("#root").append(card);
  console.log("Built", card.children.length, "elements");
</script>
```

In JSX the same result is `<div><h2>{club}</h2><p>Members: {members}</p></div>`.

## JSX rules at a glance

- Return one parent element, or a fragment.
- Close every tag. Self close empty tags.
- Use `className` and `htmlFor`.
- Use camelCase for attribute names.
- Use `{ }` for JavaScript values, and `{{ }}` for style objects.
- Component names start with a capital letter. Lowercase names are treated as HTML tags.
- Comments inside JSX need `{/* */}`.

## Common mistakes

- Error `Adjacent JSX elements must be wrapped in an enclosing tag`. You returned two top-level elements. Wrap them in `<>` and `</>`.
- Console warning `Invalid DOM property 'class'`. Use `className`.
- The page shows `{name}` as plain text. You put it in quotes in an attribute, or you forgot the braces in the text. Use `{name}` without quotes.
- Error `Unterminated JSX contents` or `Expected corresponding JSX closing tag for <div>`. A tag is not closed. Check that every opening tag has a matching closing tag.

## Try it

In your Vite project, replace `App.jsx` with this and then edit it:

```jsx
function App() {
  const club = "Computer Science Club";
  const members = 42;
  const open = true;

  return (
    <>
      <h1 className="title">{club}</h1>
      <p>{members} members</p>
      <p>{open ? "Open today" : "Closed today"}</p>
      <label htmlFor="n">Your name</label>
      <input id="n" type="text" />
    </>
  );
}

export default App;
```

Change `open` to `false` and save. The second line should change to "Closed today". Then add a `style` that makes the `h1` green.

## Exercises

1. Create variables for a cafe name and a price. Show them in a heading and a paragraph that prints the price with a 15 percent tax added.
2. Show a button that is disabled when a variable `seats` is 0. Test it with `seats` equal to 0 and to 5.
3. Build an `h2` whose text and `style.color` both come from variables. Use a ternary so the color is red when `seats` is 0 and green otherwise.

## Quick check

- Why do we write `className` and not `class`? Answer: `class` is a reserved word in JavaScript, and JSX is JavaScript, so React uses `className`.
- How many top-level elements may a component return? Answer: One. Use a fragment `<>...</>` to group several without an extra element.
- Why does `style={{ color: "red" }}` have two pairs of braces? Answer: The outer braces enter JavaScript, and the inner braces are the style object.

## Recap

- JSX is JavaScript that looks like HTML. Vite converts it before the browser runs it.
- Curly braces insert any JavaScript expression into text or attributes.
- Use `className`, `htmlFor` and camelCase attribute names.
- Return one parent element or a fragment, and close every tag.
- Comments in JSX use `{/* */}`, and styles are objects.
