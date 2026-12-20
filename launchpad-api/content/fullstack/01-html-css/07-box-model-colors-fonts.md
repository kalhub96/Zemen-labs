---
title: The box model, colors and fonts
minutes: 24
---
Every element on a page is a rectangular box. Understanding that box is the key to spacing and layout. In this lesson you will also learn how to set colors and fonts.

## The box model

Each box has four layers, from inside to outside:

1. **Content**: the text or image itself.
2. **Padding**: space between the content and the border.
3. **Border**: a line around the padding.
4. **Margin**: space outside the border, between this box and its neighbors.

```css
.card {
  width: 250px;
  padding: 16px;
  border: 2px solid #333;
  margin: 12px;
}
```

By default, `width` sets only the content width. Padding and border are added on top, so this card is 250 + 32 + 4 = 286 pixels wide. This surprises many beginners. Fix it with:

```css
* { box-sizing: border-box; }
```

Now `width` includes padding and border. The card stays 250 pixels wide. Most developers put this rule at the top of every stylesheet.

Shorthand values: `padding: 10px 20px;` means 10 top and bottom, 20 left and right. With four values, `padding: 1px 2px 3px 4px;` goes clockwise: top, right, bottom, left.

## Units

- `px` is a fixed pixel size.
- `rem` is relative to the root font size. `1rem` is usually 16px. It respects the user's settings, so prefer it for text and spacing.
- `%` is relative to the parent.

## Colors

You can write colors in several ways:

- Names: `tomato`, `navy`, `white`.
- Hex: `#2e7d32`, where pairs are red, green and blue.
- `rgb(46, 125, 50)`, the same thing in decimal.
- `hsl(123, 46%, 34%)`: hue, saturation, lightness. This is easy to adjust by hand.

Set text color with `color` and the background with `background-color`. Keep strong contrast between them so text is easy to read.

## Fonts

```css
body {
  font-family: Arial, Helvetica, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
}
```

`font-family` is a list. The browser uses the first font the visitor has. End with a generic family: `serif`, `sans-serif` or `monospace`. `line-height: 1.5` gives comfortable space between lines.

> Note: Our live editors have no internet, so we use fonts already on the computer. On a real site you can also load web fonts.

## See the box

Run this and look at the layers. The light green area is the padding, and the margin is the gap around the card.

```live
<div class="card">
  <h2>Cafe Card</h2>
  <p>Padding, border and margin in action.</p>
</div>
<div class="card">Second card</div>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; line-height: 1.5; }
  .card {
    width: 260px;
    padding: 16px;
    border: 3px solid #2e7d32;
    margin: 20px;
    background-color: #e8f5e9;
    color: #1b3a1d;
  }
</style>
```

## Try it

1. Change `padding` to `32px` and watch the green area grow.
2. Change `margin` to `0` and see how the cards touch.
3. Add `border-radius: 12px;` for rounded corners.
4. Change the font to `Georgia, serif`.
5. Remove the `box-sizing` rule and notice how the card gets wider.

## Recap

- Every element is a box: content, padding, border, margin.
- Use `box-sizing: border-box` so widths include padding and border.
- Prefer `rem` for text and spacing, and `px` for small fixed details like borders.
- Colors can be names, hex, `rgb()` or `hsl()`, and need good contrast.
- Use `font-family` with a fallback list and `line-height` for readable text.
