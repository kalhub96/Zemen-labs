---
title: How the web and a browser work
minutes: 15
---
In this lesson you will learn what happens between typing an address and seeing a page. Knowing this makes every later lesson easier, because you will know what HTML, CSS and JavaScript are each responsible for.

## Clients and servers

The web is a very large set of computers that talk to each other. Two roles matter most:

- A **client** asks for something. Your browser (Chrome, Firefox, Edge, Safari) is a client.
- A **server** is a computer that stores files and sends them when asked.

When you type `https://example.com/menu.html` in the address bar, your browser sends a **request** to the server. The server sends back a **response**, usually a file. The browser then shows that file as a page.

The address has parts:

- `https` is the protocol, the set of rules for talking. The `s` means the connection is encrypted.
- `example.com` is the domain name. A system called DNS turns it into the number address (IP address) of the server.
- `/menu.html` is the path to the file on that server.

## The three languages of the web

Almost every page is built from three languages that work together:

- **HTML** (HyperText Markup Language) describes the content and its structure: headings, paragraphs, links.
- **CSS** (Cascading Style Sheets) describes how the content looks: colors, fonts, spacing, layout.
- **JavaScript** describes behavior: what happens when you click a button.

A good picture is a house. HTML is the walls and rooms, CSS is the paint and furniture, JavaScript is the electricity and the doors that open.

In this course we study HTML and CSS. JavaScript has its own course after this one.

## What the browser does with HTML

The browser reads the HTML text from top to bottom and builds a page from it. It also asks for any extra files the page mentions, such as a CSS file or an image. Then it paints the result on your screen.

You can look at this yourself. In most browsers, right click a page and choose **Inspect**. This opens the developer tools. The **Elements** tab shows the HTML the browser built. Professional developers use it every day.

Here is a tiny page. Press run, then change the text and run again.

```live
<h1>Campus Cafe</h1>
<p>Open every day from 7:00 to 18:00.</p>
<p>Today's special: <strong>shiro with injera</strong>.</p>
<style>
  h1 { color: darkgreen; }
  p { font-family: sans-serif; }
</style>
```

The `<h1>` and `<p>` parts are HTML. Everything inside `<style>` is CSS. You did not need a server for this: the editor above acts as a tiny browser.

> Note: A file on your own computer can also be opened by double clicking it. No server is needed for simple pages.

## Your tools

You need only two things to start:

1. A browser.
2. A text editor. Visual Studio Code is free and a good choice.

Save files with the ending `.html`. Name them in lowercase, with no spaces, for example `index.html`. The name `index.html` is special: servers send it by default when you ask for a folder.

## Try it

In the editor below, change the heading to the name of your own club or class. Add a third paragraph with one fact about it. Then change the color in the CSS from `darkgreen` to `navy` and run again.

```live
<h1>My Page</h1>
<p>Write something here.</p>
<style>
  h1 { color: darkgreen; }
</style>
```

If nothing changes, check that every `<` has a matching `>`. A missing bracket is the most common beginner mistake.

## Recap

- A browser (client) requests files and a server sends them back as responses.
- A web address has a protocol, a domain name and a path.
- HTML gives structure, CSS gives style, JavaScript gives behavior.
- The browser builds the page from HTML, and the Inspect tool lets you see the result.
- A browser and a text editor are enough to start.
