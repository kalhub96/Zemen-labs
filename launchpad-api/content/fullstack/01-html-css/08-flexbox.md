---
title: Flexbox
minutes: 24
---
Flexbox is a layout tool for arranging items in a row or a column. It is perfect for navigation bars, card rows and centering things. In this lesson you will learn the handful of properties that cover most uses.

## Turning it on

Flexbox works on a parent, called the **flex container**. Its direct children become **flex items**.

```css
.row {
  display: flex;
}
```

That one line puts the children side by side, in a row. Without it, block elements stack vertically.

## The two axes

Flexbox has a **main axis** (the direction of the row) and a **cross axis** (the other direction).

- `flex-direction: row` (default) makes the main axis horizontal. `column` makes it vertical.
- `justify-content` places items along the main axis.
- `align-items` places items along the cross axis.
- `gap` adds space between items.

Common values for `justify-content`: `flex-start`, `center`, `flex-end`, `space-between`, `space-around`.

For `align-items`: `stretch` (default), `flex-start`, `center`, `flex-end`.

## Growing and wrapping

Items can share extra space. Set `flex: 1` on an item and it grows to fill what is left. If all items have `flex: 1`, they get equal widths.

By default items stay on one line and may shrink. Add `flex-wrap: wrap` to let them move to the next line when there is not enough room.

```css
.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.card { flex: 1 1 200px; }
```

`flex: 1 1 200px` means: can grow, can shrink, start at 200 pixels wide.

## Centering

Centering something both ways was once hard. With flexbox:

```css
.box {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}
```

## Experiment

Run this navigation bar. Then change `justify-content` to `center`, `flex-end` and `space-around` and see how the items move.

```live
<nav class="bar">
  <strong>CS Club</strong>
  <div class="links">
    <a href="#">Home</a>
    <a href="#">Events</a>
    <a href="#">Join</a>
  </div>
</nav>
<div class="cards">
  <div class="card">Git night</div>
  <div class="card">Web workshop</div>
  <div class="card">Hack day</div>
</div>
<style>
  body { font-family: Arial, sans-serif; }
  .bar { display: flex; justify-content: space-between; align-items: center;
         padding: 12px; background: #222; color: white; }
  .bar a { color: white; margin-left: 12px; }
  .cards { display: flex; gap: 12px; margin-top: 16px; }
  .card { flex: 1; padding: 20px; border: 2px solid #222; text-align: center; }
</style>
```

> Tip: If nothing happens, check that `display: flex` is on the parent and not on the child you want to move.

## Try it

Make the `.cards` container wrap by adding `flex-wrap: wrap;`, and give each card `flex: 1 1 180px;`. Add two more cards. Make the window narrow by dragging the divider, if your editor allows it, and see the cards wrap. Then change `flex-direction` of `.cards` to `column`.

## Recap

- `display: flex` on a parent lays out its children in a row.
- `justify-content` works on the main axis and `align-items` on the cross axis.
- `gap` gives spacing, `flex: 1` shares space, and `flex-wrap: wrap` allows new lines.
- Flexbox is best for one direction at a time: a row or a column.
