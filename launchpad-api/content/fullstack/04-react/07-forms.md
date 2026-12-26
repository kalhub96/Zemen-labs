---
title: Forms
minutes: 35
---
A form is how a user gives data to your app: a name, a choice, a message. In React you keep the form values in state so the screen and the data always match. After this lesson you will build text inputs, checkboxes, selects and textareas, keep many fields in one state object, show error messages and handle the submit.

## Controlled inputs

A **controlled input** is an input whose value is owned by React state, not by the browser. You give it two props: `value` (what to show) and `onChange` (what to do when the user types).

```jsx
import { useState } from "react";

function TitleField() {
  const [title, setTitle] = useState("");

  return (
    <div>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <p>You typed: {title}</p>
    </div>
  );
}
```

```text
(type "Hack") You typed: Hack
```

Line by line:

- `useState("")` starts with an empty string. The state is the single source of truth.
- `value={title}` makes the input always show the state.
- `onChange` runs on every key press. `e.target.value` is the new text, and `setTitle` saves it.
- React draws the component again, and the paragraph shows the new text.

The flow is a circle: the user types, the handler sets state, React shows the new state in the input.

> Note: An **uncontrolled** input has no `value` prop, so the browser keeps the text. It works, but you cannot easily clear it, check it or show it somewhere else. In this course we use controlled inputs.

### The input types

The `type` attribute works as in HTML. Common types:

- `text`: one line of text (the default).
- `email`: text that the browser checks for an at sign.
- `password`: dots instead of letters.
- `number`: only digits. The value is still a string in `e.target.value`.
- `date`: a date picker. The value looks like `"2026-03-08"`.

> Warning: `e.target.value` is always a string, even for `type="number"`. Convert with `Number(e.target.value)` before you do arithmetic.

## Checkbox, select and textarea

These three work almost the same way, with small differences.

### Checkbox

A checkbox is on or off, so its state is a boolean. Use `checked` instead of `value`, and read `e.target.checked`.

```jsx
function OnlineToggle() {
  const [online, setOnline] = useState(false);

  return (
    <label>
      <input
        type="checkbox"
        checked={online}
        onChange={(e) => setOnline(e.target.checked)}
      />
      Online event
    </label>
  );
}
```

```text
(tick the box) the state becomes true
```

Wrapping the input in a `label` means a click on the text also toggles the box.

### Select

A `select` is a dropdown. In React you put `value` on the `select` itself, not `selected` on an option.

```jsx
function CategoryPicker() {
  const [category, setCategory] = useState("workshop");

  return (
    <select value={category} onChange={(e) => setCategory(e.target.value)}>
      <option value="workshop">Workshop</option>
      <option value="talk">Talk</option>
      <option value="social">Social</option>
    </select>
  );
}
```

The `value` of the chosen `option` goes into state. The text between the tags is only what the user sees.

### Textarea

In HTML a textarea holds its text between tags. In React it is a self closing tag with `value`, like an input.

```jsx
function Description() {
  const [text, setText] = useState("");

  return (
    <div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
      />
      <p>{text.length} characters</p>
    </div>
  );
}
```

```text
(type "Bring a laptop") 14 characters
```

> Tip: Always connect a label to its field. Wrap the input in a `label`, or use `htmlFor="id"` on the label and `id="id"` on the input. React uses `htmlFor` because `for` is a JavaScript keyword.

## One state object for many fields

A real form has many fields. One `useState` per field gets long. Instead, keep one object and give each field a `name`.

```jsx
function EventForm() {
  const [form, setForm] = useState({
    title: "",
    date: "",
    category: "workshop",
    online: false,
  });

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  }

  return (
    <form>
      <input name="title" value={form.title} onChange={handleChange} />
      <input name="date" type="date" value={form.date} onChange={handleChange} />
      <select name="category" value={form.category} onChange={handleChange}>
        <option value="workshop">Workshop</option>
        <option value="talk">Talk</option>
      </select>
      <input name="online" type="checkbox" checked={form.online} onChange={handleChange} />
    </form>
  );
}
```

How `handleChange` works:

- `const { name, value, type, checked } = e.target` picks four properties out of the target (destructuring).
- `...form` copies all old fields into a new object. You must never change state directly. Always make a new object.
- `[name]: ...` is a **computed key**. If the input's `name` is `"title"`, this sets the `title` field.
- For a checkbox we store `checked`. For everything else we store `value`.

One handler now serves every field. When you add a field, you add one input with a matching `name`. The `name` must equal the key in the state object.

## Validation and error messages

**Validation** means checking that the data is acceptable before you use it. Write a function that takes the form and returns an object of error messages.

```jsx
function validate(form) {
  const errors = {};
  if (form.title.trim() === "") {
    errors.title = "Title is required";
  } else if (form.title.length < 3) {
    errors.title = "Title needs at least 3 letters";
  }
  if (form.date === "") {
    errors.date = "Pick a date";
  }
  return errors;
}
```

```text
validate({ title: "", date: "" })
-> { title: "Title is required", date: "Pick a date" }
validate({ title: "Quiz", date: "2026-03-22" })
-> {}
```

An empty object means no problems. `trim()` removes spaces at both ends, so a title of only spaces counts as empty.

Keep the errors in state and show them under the field:

```jsx
const [errors, setErrors] = useState({});

<input name="title" value={form.title} onChange={handleChange} />
{errors.title && <p className="error">{errors.title}</p>}
```

`errors.title` is `undefined` when there is no problem, so `&&` shows nothing. Remember lesson 6: the left side of `&&` is a string here, never a number, so it is safe.

> Tip: Browser rules such as `required` and `minLength` on inputs also help. Still validate in JavaScript, because you control the messages and the logic.

## Handling the submit

The submit handler runs when the user clicks the submit button or presses Enter. Steps: stop the reload, validate, then either show errors or use the data.

```jsx
function handleSubmit(e) {
  e.preventDefault();
  const found = validate(form);
  setErrors(found);
  if (Object.keys(found).length > 0) return;

  console.log("Saving", form);
  setForm({ title: "", date: "", category: "workshop", online: false });
}

<form onSubmit={handleSubmit}>
  {/* fields here */}
  <button type="submit">Add event</button>
</form>
```

```text
(empty form, click Add event)  errors appear, nothing is saved
(valid form, click Add event)  Saving { title: "Quiz night", date: "2026-03-22", ... }
```

Explanation:

- `e.preventDefault()` stops the page reload.
- `Object.keys(found)` lists the error names. If the list has items, there are errors, so we stop with `return`.
- On success we use the data, then reset the form to its first values. In the project lesson, "use the data" means adding the event to the list.

## Common mistakes

- You write `value={title}` with no `onChange`. The input is frozen and you cannot type. React warns: `You provided a value prop to a form field without an onChange handler.` Add `onChange`.
- You set `useState(undefined)` or `useState(null)` for a text field. React warns: `A component is changing an uncontrolled input to be controlled.` Start with an empty string `""`.
- You forget the `name` attribute in the shared handler pattern. Then `[name]` is an empty string and typing does nothing useful. Make `name` equal to the state key.
- You change the state object directly: `form.title = "x"`. The screen does not update. Always call `setForm({ ...form, title: "x" })`.

## Try it

In your Vite project add a `SignupForm` with a name, an email and a "I accept the rules" checkbox, kept in one state object. On submit show "Name is required", "Email must contain @" or "You must accept the rules" under the right field. When all are fine, show "Welcome, name" and clear the form. Expected: with an empty form you see three messages. With valid data you see the welcome text and empty fields.

## Exercises

1. Make a textarea with a limit of 100 characters. Show "50 characters left" and turn the text red when fewer than 10 remain.
2. Build a form with a select for the year (1 to 5) and a checkbox for "Evening class". Show the chosen values under the form.
3. Extend the event form so the date cannot be empty and the title must be unique among an array of existing titles. Show errors under each field and clear them when the user fixes the value.

## Quick check

- What two props make an input controlled? Answer: `value` (or `checked`) and `onChange`.
- Which property do you read from a checkbox change event? Answer: `e.target.checked`.
- What does `[name]: value` do in `setForm({ ...form, [name]: value })`? Answer: It uses the field's name as the key, so one handler can update any field.

## Recap

- A controlled input shows state through `value` and updates state in `onChange`.
- Checkboxes use `checked`. Selects and textareas use `value` on the element.
- `e.target.value` is always a string. Convert numbers yourself.
- Keep many fields in one object, copy it with `...form` and use `[name]` to update one field.
- Validate in a function that returns an errors object, and show messages with `&&`.
- In `onSubmit` call `preventDefault`, validate, then save and reset.
