---
title: Text, links, images and lists
minutes: 20
---
Most web pages are text, links, pictures and lists. In this lesson you will learn the elements for each of these, and how to write them in a way that works for everyone.

## Headings and paragraphs

Headings go from `<h1>` (most important) to `<h6>` (least). Use one `<h1>` per page, then `<h2>` for sections, `<h3>` for parts of sections. Do not pick a heading because it looks big. Choose it for its level. You can change size with CSS later.

```html
<h1>Campus Cafe</h1>
<h2>Drinks</h2>
<p>We make coffee the traditional way.</p>
```

Useful text elements:

- `<strong>` marks strong importance. Browsers show it bold.
- `<em>` marks emphasis. Browsers show it italic.
- `<br>` forces a line break.
- `<hr>` draws a line between topics.

## Links

A link uses the anchor element `<a>` and the `href` attribute (hypertext reference), which holds the destination:

```html
<a href="https://developer.mozilla.org">MDN Web Docs</a>
<a href="menu.html">Our menu</a>
<a href="#contact">Jump to contact</a>
```

- A full address starts with `https://` and goes to another website.
- A name like `menu.html` is a **relative** link to a file in the same folder.
- `#contact` jumps to the element on the same page that has `id="contact"`.

Write link text that makes sense alone. Write "Read the menu", not "click here".

## Images

```html
<img src="photo.jpg" alt="Two cups of coffee on a table" width="300">
```

- `src` is the path to the image file.
- `alt` is text that describes the image. Screen readers read it aloud, and it shows if the image fails to load. It is required.
- `width` and `height` help the browser keep space for the image while it loads.

> Warning: If you see a broken image icon, the `src` path is wrong. Check the file name, the folder and the capital letters.

## Lists

An unordered list uses bullets. An ordered list uses numbers. Each item is an `<li>`:

```html
<ul>
  <li>Coffee</li>
  <li>Tea</li>
</ul>
<ol>
  <li>Order</li>
  <li>Pay</li>
  <li>Enjoy</li>
</ol>
```

Use `<ul>` when order does not matter and `<ol>` when it does.

Run this example. An embedded image needs a file, so we use a link and lists here.

```live
<h2>Cafe menu</h2>
<ul>
  <li>Macchiato</li>
  <li>Spris juice</li>
  <li>Sambusa</li>
</ul>
<h2>How to order</h2>
<ol>
  <li>Choose an item</li>
  <li>Pay at the counter</li>
</ol>
<p>Learn more on <a href="https://developer.mozilla.org">MDN</a>.</p>
```

## Try it

Edit the live example below. Add a third step to the ordered list. Add a new `<h3>` called `Drinks` with its own `<ul>` of three drinks. Make the word `today` strong.

```live
<h1>Student Club</h1>
<p>Our next meeting is today at 4:00.</p>
<ol>
  <li>Arrive</li>
  <li>Sign in</li>
</ol>
```

## Recap

- Use headings by level: one `<h1>`, then `<h2>`, `<h3>` in order.
- `<a href="...">` makes links, and relative links point to your own files.
- `<img>` needs `src` and a useful `alt`.
- `<ul>` is for bullets, `<ol>` for numbered steps, and each item is an `<li>`.
- Use `<strong>` and `<em>` for meaning, not just looks.
