---
title: HTML document structure
minutes: 18
---
Every web page follows the same skeleton. In this lesson you will learn that skeleton, how tags and attributes work, and how to avoid the mistakes that break pages.

## Tags, elements and attributes

HTML is made of **elements**. Most elements have an opening tag, some content, and a closing tag:

```html
<p>Hello, student.</p>
```

- `<p>` is the opening tag.
- `</p>` is the closing tag. It has a slash.
- Everything between them is the content.

Some elements have no content and no closing tag. They are called void elements. Examples are `<br>` (line break) and `<img>` (image).

An **attribute** gives extra information to an element. It goes inside the opening tag as `name="value"`:

```html
<p lang="am" id="greeting">Selam</p>
```

Elements can sit inside other elements. This is called **nesting**. Close the inner element before the outer one:

```html
<p>This is <em>important</em> news.</p>
```

## The page skeleton

A complete page looks like this:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>My Cafe</title>
  </head>
  <body>
    <h1>Welcome</h1>
  </body>
</html>
```

Line by line:

- `<!DOCTYPE html>` tells the browser to use modern HTML rules.
- `<html lang="en">` is the root element. `lang` names the language, which helps screen readers and translation tools.
- `<head>` holds information about the page that is not shown on the page itself.
- `<meta charset="utf-8">` lets the page show all characters correctly, including Amharic letters.
- The `viewport` meta tag makes pages behave well on phones. We use it again in the responsive design lesson.
- `<title>` is the text shown on the browser tab.
- `<body>` holds everything the visitor sees.

> Tip: Indent nested elements by two spaces. It makes mistakes easy to see.

## Comments and whitespace

A comment is a note for humans. The browser ignores it:

```html
<!-- This is a comment -->
```

HTML also ignores extra spaces and blank lines. Ten spaces in a row show as one. This is why you can format your code neatly without changing how the page looks.

## Common mistakes

- Forgetting a closing tag. The rest of the page may look wrong.
- Using a curly quote in an attribute. Always use plain straight quotes `"`.
- Writing `<Title>` or `<BODY>`. It works, but lowercase is the standard.

A browser never shows an error for bad HTML. It tries to guess what you meant. So when a page looks strange, look at your tags first.

## Try it

The page below has one unclosed tag, so the whole sentence turns italic. Fix it so only the word `fresh` is italic. The live editor shows just the body part, so we focus on nesting.

```live
<h1>Campus Cafe</h1>
<p>We serve <em>fresh bread every morning.</p>
<p>Come early!</p>
```

Close `</em>` right after the word `fresh`. Then run it again.

For the full practice, create a file named `index.html` on your computer. Type the whole skeleton above from memory, set the title to your own name, and open the file in your browser. Check that the tab shows your title.

## Recap

- An element is an opening tag, content and a closing tag. Void elements have no closing tag.
- Attributes go in the opening tag as `name="value"`.
- Every page needs `<!DOCTYPE html>`, `<html>`, `<head>` and `<body>`.
- The head holds page information, the body holds visible content.
- Close inner elements before outer ones.
