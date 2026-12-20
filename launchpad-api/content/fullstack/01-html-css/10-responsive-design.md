---
title: Responsive design with media queries
minutes: 22
---
People open your page on phones, tablets and large monitors. Responsive design means one page that looks good on all of them. In this lesson you will learn the three tools for that and finish with a small responsive page.

## Step one: the viewport tag

Phones pretend to be wide and then shrink the page. To stop that, your head must contain:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

This tells the phone to use its real screen width. You met this tag in lesson two. Without it, nothing else in this lesson will work on a phone.

## Step two: flexible sizes

Avoid fixed widths for big areas. Prefer:

- `max-width` instead of `width`, so a box can shrink on small screens.
- Percentages and `fr` units.
- Images that never overflow:

```css
img { max-width: 100%; height: auto; }
```

## Step three: media queries

A **media query** applies CSS only when a condition is true, such as the screen width.

```css
.cards { display: grid; grid-template-columns: 1fr; gap: 12px; }

@media (min-width: 600px) {
  .cards { grid-template-columns: 1fr 1fr; }
}

@media (min-width: 900px) {
  .cards { grid-template-columns: 1fr 1fr 1fr; }
}
```

Read it: by default one column. When the screen is at least 600 pixels wide, two columns. At 900 pixels or more, three.

This style is called **mobile first**: write the phone layout first, then add `min-width` queries for bigger screens. It is simpler and loads faster on phones.

Common breakpoints are around 600, 900 and 1200 pixels, but let your content decide. If the layout looks bad at some width, add a breakpoint there.

> Tip: In a real browser, open the developer tools and click the device icon to test phone sizes.

## Try a responsive page

The next example changes its layout and color with width. On a wide screen the cards sit in a row and turn green. In the editor you may not be able to resize the preview, but you can change the breakpoint number to a small value like `300px` or a huge one like `3000px` to see the effect.

```live
<h1>Club Events</h1>
<div class="cards">
  <div class="card">Git night</div>
  <div class="card">Web workshop</div>
  <div class="card">Hack day</div>
</div>
<style>
  body { font-family: Arial, sans-serif; margin: 12px; }
  .cards { display: grid; gap: 12px; grid-template-columns: 1fr; }
  .card { padding: 20px; background: #fff3e0; border: 2px solid #e65100; }
  @media (min-width: 400px) {
    .cards { grid-template-columns: 1fr 1fr 1fr; }
    .card { background: #e8f5e9; border-color: #2e7d32; }
  }
</style>
```

## Try it

Make a small page on your own computer:

1. Create `index.html` with the viewport tag and three `<article>` cards.
2. Style it as one column on phones.
3. Add a `min-width: 700px` query that shows the cards in a row with flexbox.
4. Open it in your browser, drag the window narrower and wider, and watch the layout change.
5. Check it with the device icon in the developer tools.

You now know the full set of basics: structure, content, style, layout and responsiveness. The next course adds behavior with JavaScript.

## Recap

- Always include the viewport meta tag.
- Use flexible sizes: `max-width`, percentages, `fr`, and `img { max-width: 100%; }`.
- `@media (min-width: ...)` applies CSS from a certain width up.
- Design for phones first, then add queries for larger screens.
- Test by resizing the window and by using the device tools.
