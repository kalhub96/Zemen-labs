---
title: CSS Grid
minutes: 24
---
Flexbox arranges items in one direction. CSS Grid arranges items in rows and columns at the same time. In this lesson you will build grid layouts for galleries, dashboards and whole page layouts.

## A first grid

Like flexbox, grid starts on a parent:

```css
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}
```

This makes three equal columns. The unit `fr` means a fraction of the free space. `2fr 1fr` gives the first column twice the width of the second. Rows are created automatically as children are added.

You can mix units: `200px 1fr` makes a fixed sidebar and a flexible main area.

## The repeat function and auto columns

Writing `1fr` many times is tiring. Use `repeat`:

```css
grid-template-columns: repeat(3, 1fr);
```

A very useful pattern makes a responsive gallery with no media query:

```css
grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
```

This says: fit as many columns as possible, each at least 160 pixels wide, sharing the leftover space. When the screen is narrow the number of columns drops by itself.

## Spanning cells

An item can cover several columns or rows:

```css
.wide { grid-column: span 2; }
.tall { grid-row: span 2; }
```

## Named areas

You can draw a whole page layout in text:

```css
.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-areas:
    "header header"
    "side   main"
    "footer footer";
}
header { grid-area: header; }
```

Each area name is then given to an element with `grid-area`. This reads like a map of your page.

## Grid or flexbox?

- One direction, content decides the size: flexbox.
- Rows and columns together, layout decides the size: grid.
- They work well together. A grid page can hold flexbox navigation bars.

## Run it

This example uses named areas for a page layout. Run it, then change the sidebar column from `140px` to `220px`.

```live
<div class="page">
  <header>Header</header>
  <aside>Menu</aside>
  <main>Main content</main>
  <footer>Footer</footer>
</div>
<style>
  body { font-family: Arial, sans-serif; }
  .page {
    display: grid;
    grid-template-columns: 140px 1fr;
    grid-template-areas:
      "head head"
      "side main"
      "foot foot";
    gap: 8px;
  }
  .page > * { padding: 16px; background: #e3f2fd; border: 1px solid #1565c0; }
  header { grid-area: head; }
  aside { grid-area: side; }
  main { grid-area: main; min-height: 100px; }
  footer { grid-area: foot; }
</style>
```

> Warning: Every name inside `grid-template-areas` must match a `grid-area` value exactly. A typo leaves the item out of place.

## Try it

Edit the example: make the layout one column on top: remove the `side` column and put `aside` above `main`. Then create a second example with a photo gallery of six `<div>` boxes using `repeat(auto-fit, minmax(120px, 1fr))` and see how the boxes fill the space.

## Recap

- `display: grid` with `grid-template-columns` creates rows and columns.
- `fr` shares free space, and `repeat()` shortens repeated values.
- `repeat(auto-fit, minmax(160px, 1fr))` gives a gallery that adapts by itself.
- `grid-column: span 2` and `grid-template-areas` control where items go.
