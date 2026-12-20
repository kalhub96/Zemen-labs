---
title: CSS selectors and the cascade
minutes: 22
---
CSS is a list of rules. Each rule picks some elements and sets how they look. In this lesson you will learn how to pick elements and what happens when two rules disagree.

## Anatomy of a rule

```css
p {
  color: darkgreen;
  font-size: 18px;
}
```

- `p` is the **selector**: which elements to style.
- Inside the braces are **declarations**. Each is a `property: value;` pair. Do not forget the semicolon.

You can add CSS in three ways. The best way is an external file linked from the head:

```html
<link rel="stylesheet" href="style.css">
```

You can also write CSS in a `<style>` element, or in a `style` attribute on one element. In our live editors we use `<style>`.

## Selectors

- Element selector: `h2` picks all `<h2>` elements.
- Class selector: `.card` picks elements with `class="card"`. Many elements can share a class.
- ID selector: `#top` picks the one element with `id="top"`. An id must be unique.
- Descendant selector: `nav a` picks links inside a nav.
- Group selector: `h1, h2` applies the rule to both.
- Pseudo class: `a:hover` applies when the mouse is over a link.

Classes are the tool you will use most. Give a name that says what the thing is, like `menu-item`, not what it looks like.

## The cascade

Sometimes several rules target the same element. The browser must choose. It follows this order:

1. **Specificity**: a more specific selector wins. An id beats a class, and a class beats an element.
2. **Order**: if specificity is equal, the rule written later wins.

There is also **inheritance**. Some properties, such as `color` and `font-family`, pass from a parent to its children. If you set `color` on `body`, all text gets it unless a rule changes it.

> Tip: Avoid `!important`. It forces a rule to win and makes problems harder to fix later.

## Watch the cascade

In the live example, the paragraph with class `note` has three rules fighting. Predict the color before you run it.

```live
<p>Normal paragraph.</p>
<p class="note">A note paragraph.</p>
<p class="note" id="warn">A warning note.</p>
<style>
  p { color: gray; }
  .note { color: blue; }
  #warn { color: red; }
  .note:hover { background: yellow; }
</style>
```

The first paragraph is gray. The second is blue because a class beats an element. The third is red because an id beats a class. Move `p { color: gray; }` to the end of the style block and run again. Nothing changes, because specificity is checked before order.

## Try it

Make all `<p>` text 20 pixels. Make elements with the class `note` bold using `font-weight: bold;`. Then make the `#warn` paragraph have a red left border using `border-left: 4px solid red;`.

If a rule does not work, open Inspect in a real browser. Crossed out lines show rules that lost. Also check for typos: `colour` does not work, only `color`.

## Recap

- A CSS rule is a selector plus declarations in braces.
- Select by element, class (`.name`), id (`#name`) or relationship (`nav a`).
- When rules clash, higher specificity wins, then the later rule.
- Some properties are inherited from parent to child.
- Link CSS from a separate file with `<link rel="stylesheet">`.
