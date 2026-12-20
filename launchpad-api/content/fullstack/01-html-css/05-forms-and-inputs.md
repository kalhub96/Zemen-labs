---
title: Forms and inputs
minutes: 22
---
Forms let visitors send information: sign up, log in, search, order food. In this lesson you will build a form and learn what each part does.

## The form element

A form wraps its fields. Two attributes matter:

- `action` is the address the data is sent to.
- `method` is how it is sent. `get` puts data in the address (good for search). `post` sends it in the request body (good for sign up and passwords).

```html
<form action="/signup" method="post">
  ...fields go here...
</form>
```

In this course we do not have a server, so we only build the visible form. Later courses show how a server receives the data.

## Inputs and labels

The `<input>` element is a field. Its `type` attribute changes how it works:

- `text`, `email`, `password`, `number`, `date`
- `checkbox` for yes or no choices
- `radio` for one choice from a group
- `submit` for a send button

Every field needs a `<label>`. Connect them with `for` on the label and `id` on the input:

```html
<label for="email">Email</label>
<input type="email" id="email" name="email" required>
```

The `name` attribute is the key under which the value is sent. A field without a `name` is not sent. When a visitor clicks the label text, the input gets focus. This helps people on phones and screen reader users.

Other form elements:

- `<textarea>` for long text.
- `<select>` with `<option>` items for a drop down list.
- `<button type="submit">` for a button.

## Built in checks

Browsers can check input for you:

- `required` stops sending when the field is empty.
- `minlength` and `maxlength` limit text length.
- `min` and `max` limit numbers.
- `type="email"` checks that the value looks like an email.

> Note: Browser checks help users, but they can be bypassed. Real applications must check the data again on the server.

## A full example

Run this registration form. Try to send it empty, then with a wrong email. Because there is no server, the page may just reload or do nothing, but the browser checks still show messages.

```live
<form action="#" method="get">
  <p><label for="n">Full name</label><br>
  <input type="text" id="n" name="name" required></p>
  <p><label for="e">Email</label><br>
  <input type="email" id="e" name="email" required></p>
  <p><label for="y">Year</label><br>
  <select id="y" name="year">
    <option value="1">First year</option>
    <option value="2">Second year</option>
  </select></p>
  <p><input type="checkbox" id="c" name="news">
  <label for="c">Send me club news</label></p>
  <button type="submit">Join</button>
</form>
```

## Try it

Add a `<textarea id="m" name="message">` with its own label called `Why do you want to join?`. Add a password input that needs at least 8 characters, using `minlength="8"`. Click Join with a short password and read the browser message.

Remember: labels and ids must match exactly, including capital letters.

## Recap

- `<form>` wraps fields, with `action` and `method`.
- Use `<input>` with the right `type`, plus a `<label>` linked by `for` and `id`.
- The `name` attribute decides the key of the sent value.
- `required`, `minlength`, `min`, `max` and `type="email"` give built in checks.
- Use `<textarea>`, `<select>` and `<button>` for other kinds of input.
