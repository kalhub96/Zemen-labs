# Lesson content spec (Zemen Labs)

Audience: first and second year university students in Ethiopia, many new to programming. Plain, friendly English. Short sentences. Explain every new word the first time. No emoji. No marketing language.

## Files
content/fullstack/<NN-course-slug>/course.json
content/fullstack/<NN-course-slug>/<NN-lesson-slug>.md   (NN is 01, 02, ... in teaching order)

course.json:
{ "title": "<exact title given in your brief>", "summary": "<one sentence, 40 to 140 characters>", "difficulty": "Beginner|Intermediate|Advanced", "format": "Interactive|Text|Video", "skills": ["<up to 6 short skills, shown on the certificate>"] }

Lesson file:
---
title: Short lesson title
minutes: 25
---
<body in the format below>

minutes is a whole number from 12 to 40: honest reading plus practice time.
Body length: 2500 to 5500 characters. Never above 7000.
Do NOT repeat the title as a heading in the body (the page shows it).

## Body format (this exact dialect is the only one the website understands)
- Section headings: `## Heading` and `### Subheading`. Never use `#`.
- Paragraphs separated by one blank line.
- Bullet lists: lines starting with `- `. Numbered lists: lines starting with `1. `, `2. `.
- Inline: `code`, **bold**, and links as [text](https://...). Only https links.
- Callouts: a line starting with `> Tip: `, `> Note: ` or `> Warning: ` (one line each).
- Code blocks: three backticks plus a language: html css js ts jsx tsx bash sql json text. Close with three backticks. Keep each block under 30 lines.
- Live editor (student can edit and run it in the page): a block that starts with three backticks plus `live` and ends with three backticks. Its content is a small complete example made of HTML with optional <style> and <script>. It runs in a sandbox with no internet. Rules: no external scripts, fonts or images, no fetch to real URLs, under 35 lines, must work as written and show something visible (or use console.log, the page shows console output below the preview). Use a live block when the student can learn by changing the code.
- Do not write raw HTML outside code blocks. Do not use tables, images or HTML comments.
- Do NOT add video lines. Videos are added separately.

## Lesson shape (use it for every lesson)
1. One or two sentences: what you will learn and why it matters.
2. Two to four `##` sections that teach with small examples. Show the code, then explain it in plain words.
3. `## Try it`: a small concrete task the student does themselves (in a live block when possible, otherwise on their own machine).
4. `## Recap`: three to five bullets.
Build up gently: each lesson may use only ideas from earlier lessons in the same course or from earlier courses in this order: HTML and CSS Basics, JavaScript Essentials, Git and GitHub, React Fundamentals, TypeScript Basics, Node.js and REST APIs, SQL and Database Design, Docker and Deployment.

## Quality bar
- All code must be correct and run as shown on current versions (Node 22, React 19, TypeScript 5, PostgreSQL or SQLite style SQL stated clearly, Docker 27).
- Prefer modern practice: const and let, async and await, semantic HTML, flexbox and grid, function components and hooks, parameterized SQL queries.
- Mention a common mistake and how to read the error message when relevant.
- Be concrete: real small examples (a todo list, a cafe menu, a student grade list, a club events page), not abstract foo bar.
- Facts must be accurate. If unsure, leave it out.


# DEEP FORMAT (this section overrides the length and shape rules above)

Goal: lessons as complete as W3Schools. A student who reads one lesson fully should understand the topic and be able to use it. Explain everything that is needed. Do not skip basics.

course.json also needs "track": "Full Stack" or "AI and ML" or "Cybersecurity" (given in your brief).

Length: 6000 to 9500 characters per lesson body. Never above 11000. minutes is 20 to 45.

Lesson shape:
1. Opening: two to three sentences. What the topic is, why it matters, what you will be able to do after.
2. Four to six `##` sections. Each section: one idea, plain explanation, then a small code example, then a line by line explanation of what the code does and what it prints or shows. Cover syntax, every common option, and the rules a beginner trips on. Use `###` for variations.
3. Show the output. For code that prints, add a `text` block with the exact output.
4. `## Common mistakes`: two to four real mistakes with the exact error message or symptom and the fix.
5. `## Try it`: a live editor block (web topics) or a precise task with expected output (other topics). Say what to change and what they should see.
6. `## Exercises`: a numbered list of three tasks from easy to harder. No answers.
7. `## Quick check`: three questions, each followed by its answer on the next line as `Answer: ...`. Use a bullet for each question: `- Question? Answer: ...`.
8. `## Recap`: four to six bullets.

Use callouts (`> Tip:`, `> Note:`, `> Warning:`) generously, one line each. Define every new term the first time. Include small reference lists (for example all common HTML tags of a kind, all common array methods) as bullet lists with one short line each. Tables are not supported: use bullet lists.

Non web topics (Python, machine learning, Linux, networking, security): the live editor cannot run them, so use normal code blocks plus a `text` block with the exact output. Python: Python 3.12, standard library plus numpy, pandas and scikit-learn only where the course needs them. Linux commands: bash on Ubuntu. Show commands with a `bash` block and output with `text`.

Security lessons teach defence. Show the vulnerable pattern briefly and the fix. Never write working exploits, payload lists or attack tooling instructions.
