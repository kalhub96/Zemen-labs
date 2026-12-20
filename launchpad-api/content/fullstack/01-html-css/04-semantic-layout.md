---
title: Semantic layout elements
minutes: 18
---
You can build a page with only `<div>` elements, but it is hard for search engines, screen readers and other developers to understand. In this lesson you will learn the elements that describe what each part of a page is.

## What semantic means

**Semantic** means "carries meaning". A `<div>` is a plain box with no meaning. A `<nav>` is a box that says "this is navigation". Both can look the same on screen, but the second one gives information to tools. A blind visitor using a screen reader can jump straight to the main content if you mark it with `<main>`.

## The main layout elements

- `<header>` introduces a page or a section. It often holds the logo and title.
- `<nav>` holds the main links of the site.
- `<main>` holds the unique main content. Use it once per page.
- `<section>` groups related content, usually with its own heading.
- `<article>` is content that makes sense alone, such as a news post or a comment.
- `<aside>` is side content, such as related links.
- `<footer>` closes a page or a section. It often holds contact details and copyright.

A page for a club events site could look like this:

```html
<body>
  <header>
    <h1>CS Club</h1>
    <nav>
      <a href="index.html">Home</a>
      <a href="events.html">Events</a>
    </nav>
  </header>
  <main>
    <section>
      <h2>Upcoming events</h2>
      <article>
        <h3>Intro to Git</h3>
        <p>Saturday at 9:00 in Lab 2.</p>
      </article>
    </section>
    <aside>
      <p>Bring your own laptop.</p>
    </aside>
  </main>
  <footer>
    <p>Contact: club@example.com</p>
  </footer>
</body>
```

Notice how you can read the structure of the page just from the tag names.

## Choosing the right element

Ask: "What is this part?" and pick the matching element.

- A group of links for moving around the site: `<nav>`.
- A blog post or product card that could be shared alone: `<article>`.
- A thematic group with a heading: `<section>`.
- Only if nothing else fits, and you need a box for styling: `<div>`.

For small pieces inside text, `<span>` is the plain inline version, like `<div>` but without line breaks.

Other useful elements are `<figure>` with `<figcaption>` for an image and its caption, and `<time datetime="2027-01-15">` for dates.

> Tip: Do not put `<main>` inside `<article>`, and do not use more than one `<h1>` in the page. These are common mistakes.

## See the structure

The example below has a little CSS only to show the borders of each element. Run it and see how the layout elements stack. Block elements such as these take the full width by default.

```live
<header><h1>CS Club</h1><nav><a href="#">Home</a> <a href="#">Events</a></nav></header>
<main>
  <section>
    <h2>Events</h2>
    <article><h3>Intro to Git</h3><p>Saturday, 9:00</p></article>
  </section>
  <aside><p>Bring a laptop.</p></aside>
</main>
<footer><p>club@example.com</p></footer>
<style>
  header, main, section, article, aside, footer, nav {
    border: 2px solid #888; margin: 6px; padding: 6px;
  }
</style>
```

## Try it

Add a second `<article>` called `Web Design Night` with a time. Then add a `<figure>` inside the first article that holds a `<figcaption>` with the text `Last year's session`. Run to see the borders.

## Recap

- Semantic elements describe the role of a part of the page.
- Common ones are `header`, `nav`, `main`, `section`, `article`, `aside` and `footer`.
- Use `<main>` once per page, and `<div>` and `<span>` only when nothing else fits.
- Good semantics help accessibility, search engines and your own teammates.
