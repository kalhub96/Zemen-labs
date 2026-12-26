---
title: Good habits and team workflow
minutes: 35
---
Knowing the commands is half of Git. The other half is habits that keep a project clean and safe. In this lesson you will learn `.gitignore`, good commit messages, `stash`, tags, how to protect secrets, a simple workflow for a club project and a command reference.

## The .gitignore file

Some files should never be committed: dependencies (such as `node_modules`), build output, editor settings and secret files. A file named `.gitignore` in the project root lists patterns Git must skip.

```text
node_modules/
dist/
build/
.env
.DS_Store
Thumbs.db
*.log
```

The first three lines skip dependencies and build output. `.env` skips secrets. The next two skip system files and the last skips logs.

How patterns work:

- A line that starts with the hash sign is a comment.
- `node_modules/` ignores a folder with that name.
- `*.log` ignores every file ending in `.log`.
- `!important.log` re-includes a file that an earlier rule ignored.

Check whether a file is ignored:

```bash
git check-ignore -v .env
```

```text
.gitignore:5:.env	.env
```

> Warning: `.gitignore` only affects files Git does not track yet. If you committed `.env` before, add it to `.gitignore` and also run `git rm --cached .env`, then commit.

> Tip: The site gitignore.io and the GitHub new repository form offer ready made `.gitignore` templates for many languages.

## Good commit messages

A commit message is a note to your future self and your team. Follow these rules:

- First line: a short summary, around 50 characters.
- Use the imperative mood, like giving an order: `Add`, `Fix`, `Remove`, `Rename`.
- Do not end the first line with a full stop.
- If needed, leave one blank line and write more detail on why the change was made.
- One commit means one logical change.

Weak and good messages:

```text
Bad:   update
Bad:   fixed stuff
Good:  Fix wrong price of tea on the menu page
Good:  Add login form with email validation
```

A longer message from the terminal:

```bash
git commit -m "Add events page" -m "Lists the next three club events. Dates are written by hand for now."
```

Each `-m` is a new paragraph.

## Saving work for later with git stash

Sometimes you are halfway through a change and must switch branches, for example to fix a bug. You do not want to commit unfinished work. **Stash** puts your uncommitted changes in a safe shelf.

```bash
git stash
```

```text
Saved working directory and index state WIP on main: 5d1e7a2 Add juice to the menu
```

Your files go back to the last commit. Do the other job, then bring the work back:

```bash
git stash list
git stash pop
```

```text
stash@{0}: WIP on main: 5d1e7a2 Add juice to the menu
```

- `git stash` saves tracked changes. Use `git stash -u` to include untracked files too.
- `git stash list` shows saved stashes.
- `git stash pop` restores the newest stash and removes it from the list.
- `git stash apply` restores it but keeps it in the list.
- `git stash drop` deletes the newest stash.

## Tags

A **tag** is a fixed name for one commit. Teams use tags for releases like `v1.0.0`.

```bash
git tag -a v1.0.0 -m "First release"
git tag
```

```text
v1.0.0
```

Tags are not pushed by default:

```bash
git push origin v1.0.0
```

Or send all tags with `git push --tags`. Go back and look at a tag with `git show v1.0.0`.

## Never commit secrets

A secret is a password, an API key, a token or a private key. If you push one to GitHub, bots can find it within minutes, even in a private repository that later becomes public.

Rules:

- Keep secrets in a `.env` file and list `.env` in `.gitignore` before the first commit.
- Commit a `.env.example` file with fake values so teammates know what is needed.
- If you pushed a secret, deleting it in a new commit is not enough, because history keeps it. Change the secret immediately (generate a new key or password), and then clean up history if needed.

> Warning: Treat any secret that reached GitHub as stolen. Replace it first, everything else second.

## A simple team workflow for a club project

Use this for a group of three to six students:

1. `main` always works. Nobody pushes to it directly. In GitHub settings, add branch protection that requires a pull request.
2. Write tasks as GitHub issues.
3. For each task: `git switch main`, `git pull`, `git switch -c short-task-name`.
4. Commit small steps with clear messages.
5. Push and open a PR. Link the issue with `Closes #number`.
6. One teammate reviews. Fix comments.
7. Squash and merge, delete the branch, pull `main`.
8. Pull often, so your branch does not drift away.

## Command reference

- `git init` creates a repository.
- `git status` shows the state of files.
- `git add file` stages changes.
- `git commit -m "msg"` saves a commit.
- `git log --oneline` shows history.
- `git diff` and `git diff --staged` show changes.
- `git restore file` discards edits.
- `git restore --staged file` unstages.
- `git reset --soft HEAD~1` undoes the last commit and keeps changes.
- `git revert hash` undoes a commit with a new commit.
- `git branch` lists branches.
- `git switch -c name` creates and switches.
- `git merge name` merges a branch.
- `git clone URL` copies a repository.
- `git remote -v` lists remotes.
- `git push`, `git pull` and `git fetch` talk to the remote.
- `git stash` and `git stash pop` shelve and restore work.
- `git tag -a v1.0.0 -m "msg"` creates a tag.

## Common mistakes

- **Committing node_modules.** The repository becomes huge. Add it to `.gitignore` early.
- **Huge commits with the message "work".** They are hard to review and impossible to undo partly.
- **Losing a stash.** `git stash pop` can hit a conflict and keeps the stash in the list. Resolve the conflict, then drop it manually.
- **Forgetting to push tags.** The tag exists only on your computer until you push it.

## Try it

1. In a project folder create a file `.env` with the line `API_KEY=12345` and a `.gitignore` containing `.env`.
2. Run `git status` and confirm `.env` is not listed.
3. Edit another file, run `git stash`, check that the file is clean, then run `git stash pop`.
4. Create the tag `v0.1.0` and push it with `git push origin v0.1.0`.

Expected result: `git status` never shows `.env`. After `git stash pop` your edit returns. On GitHub the Tags list shows `v0.1.0`.

## Exercises

1. Write a `.gitignore` for a project that has a `node_modules` folder, a `dist` folder and `.log` files.
2. Rewrite these bad messages: `fix`, `changes`, `final version`. Imagine what they did.
3. Write a one page rule list for your own group project: branch names, PR rules and who reviews.

## Quick check

- Why add `.env` to `.gitignore`? Answer: To keep passwords and keys out of the repository and off GitHub.
- What does `git stash pop` do? Answer: It restores the most recently stashed changes and removes that stash from the list.
- Does a tag go to GitHub automatically with `git push`? Answer: No. You must run `git push origin tagname` or `git push --tags`.

## Recap

- `.gitignore` keeps dependencies, build files and secrets out of Git.
- Write short imperative commit messages, one change per commit.
- `git stash` shelves unfinished work. Tags mark releases.
- A leaked secret must be replaced at once.
- A good club workflow uses issues, short branches, pull requests and reviews.
