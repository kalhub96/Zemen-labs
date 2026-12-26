---
title: History and undoing mistakes
minutes: 35
---
Git remembers everything, so you can look at the past and fix mistakes safely. In this lesson you will read history with `log`, compare changes with `diff` and `show`, and undo work with `restore`, `reset`, `revert` and `commit --amend`.

## Reading history with git log

Assume the cafe menu project from the last lesson now has four commits.

```bash
git log
```

```text
commit 5d1e7a2c9b0f4e6a8d3c1b2a7f9e0d4c6b5a3f21
Author: Abebe Kebede <abebe@example.com>
Date:   Mon Jan 6 10:15:32 2025 +0300

    Add juice to the menu

commit 8b71d04e2a9c5f7b1d3e6a8c0b4f2d9e7a1c3b5d
Author: Abebe Kebede <abebe@example.com>
Date:   Mon Jan 6 09:50:10 2025 +0300

    Add tea to the menu
```

Each entry shows the full hash, the author, the date and the message. If the list is long, press `q` to leave it.

Useful options:

- `git log --oneline` shows one short line per commit.
- `git log -3` shows the last 3 commits.
- `git log --author="Abebe"` shows commits by one author.
- `git log --since="2 days ago"` filters by time.
- `git log --stat` lists the files changed in each commit.
- `git log --oneline --graph --all` draws branches as a small graph.

```bash
git log --oneline
```

```text
5d1e7a2 Add juice to the menu
8b71d04 Add tea to the menu
3f2a9c1 Add first menu item
```

## Comparing with git diff

`git diff` shows exactly which lines changed. Lines starting with `-` were removed and lines starting with `+` were added.

Edit `menu.txt` and change the price of coffee, then run:

```bash
git diff
```

```text
diff --git a/menu.txt b/menu.txt
index 4c1a2b3..9e8d7f6 100644
--- a/menu.txt
+++ b/menu.txt
@@ -1,3 +1,3 @@
-Coffee 30 birr
+Coffee 35 birr
 Tea 20 birr
 Juice 40 birr
```

Three forms to remember:

- `git diff` compares the working directory with the staging area. It shows changes you have not staged yet.
- `git diff --staged` compares staging with the last commit. It shows what the next commit will contain.
- `git diff 3f2a9c1 5d1e7a2` compares two commits.

> Tip: Run `git diff --staged` right before `git commit`. It is a final check that you commit what you intend.

## Looking at one commit with git show

```bash
git show 8b71d04
```

```text
commit 8b71d04e2a9c5f7b1d3e6a8c0b4f2d9e7a1c3b5d
Author: Abebe Kebede <abebe@example.com>
Date:   Mon Jan 6 09:50:10 2025

    Add tea to the menu

diff --git a/menu.txt b/menu.txt
@@ -1 +1,2 @@
 Coffee 30 birr
+Tea 20 birr
```

You only need the first 7 or so characters of the hash, as long as they are unique. `git show` alone shows the latest commit.

## Undoing changes that are not committed

### Discard changes in a file with git restore

You edited `menu.txt` but you want the last committed version back:

```bash
git restore menu.txt
```

The file returns to its committed state. There is no output.

> Warning: `git restore file` throws away your uncommitted edits for good. Git cannot bring them back because they were never saved.

### Unstage a file

You ran `git add` on a file by mistake:

```bash
git restore --staged menu.txt
```

The file leaves the staging area but your edits stay in the working directory.

## Undoing commits

There are three tools. Pick by situation.

### Fix the last commit with git commit --amend

You made a commit with a typo in the message, or forgot a file:

```bash
git commit --amend -m "Add juice to the menu with price"
```

To add a forgotten file first, stage it, then amend:

```bash
git add drinks.txt
git commit --amend --no-edit
```

`--no-edit` keeps the old message. Amend replaces the last commit with a new one, so its hash changes.

> Warning: Amend only commits that you have not shared yet. Changing shared history causes trouble for your teammates.

### Move back with git reset

`git reset` moves the current branch to an older commit. It has three modes:

- `--soft`: moves the branch back but keeps your changes staged.
- `--mixed` (the default): moves back and unstages the changes, but keeps the files as they are.
- `--hard`: moves back and also deletes the changes in your files.

Undo the last commit but keep the work, so you can commit again properly:

```bash
git reset --soft HEAD~1
```

`HEAD` means the commit you are on now. `HEAD~1` means one commit before it. `HEAD~2` means two before.

```bash
git reset --hard HEAD~1
```

```text
HEAD is now at 8b71d04 Add tea to the menu
```

> Warning: `--hard` destroys uncommitted work. Use it only when you are sure. Do not reset commits that were already pushed.

### Safe undo for shared work with git revert

`git revert` does not erase history. It creates a new commit that does the opposite of an older commit.

```bash
git revert 5d1e7a2
```

Git opens an editor with a message like `Revert "Add juice to the menu"`. Save and close it. Then:

```bash
git log --oneline
```

```text
a94c3be Revert "Add juice to the menu"
5d1e7a2 Add juice to the menu
8b71d04 Add tea to the menu
```

The history keeps both. That is why revert is the right choice for commits that your team already has.

- Use `restore` for uncommitted edits.
- Use `amend` or `reset` for local commits nobody else has.
- Use `revert` for commits that were shared.

## Common mistakes

- **Using reset --hard and losing work.** There is no message asking if you are sure. Run `git status` and `git diff` first.
- **Wrong hash.** `fatal: bad revision 'abc123'` or `unknown revision` means the hash does not exist here. Copy it again from `git log --oneline`.
- **Stuck in the log screen.** The log shows a pager with a `:` or `(END)` at the bottom. Press `q` to quit.
- **Using the caret form on Windows.** In Command Prompt the symbol `^` is special, so `HEAD^` may fail. Use `HEAD~1` instead, which works everywhere.

## Try it

In your `my-first-repo` project:

1. Make 3 commits that each add a line to `notes.txt`.
2. Run `git log --oneline` and then `git show` on the middle commit.
3. Change a line and run `git diff`. Then run `git restore notes.txt` and `git diff` again.
4. Run `git revert HEAD` and save the message.
5. Run `git log --oneline`.

Expected result: step 3 shows a diff first and nothing the second time. Step 5 shows four commits, and the top one starts with `Revert`.

## Exercises

1. Make a commit with a spelling mistake in the message and fix it with `--amend`.
2. Stage a file with `git add`, then unstage it with `git restore --staged`. Check each step with `git status`.
3. Compare the first and last commit of your project with `git diff`. Explain which lines were added.

## Quick check

- Which command shows the changes you staged but did not commit yet? Answer: `git diff --staged`
- Why is `git revert` safer than `git reset` for shared commits? Answer: Revert adds a new commit and keeps history, while reset rewrites history that teammates may already have.
- What does `HEAD~1` mean? Answer: The commit before the one you are on now.

## Recap

- `git log` shows history. Use `--oneline`, `-n` and `--graph` for a short view.
- `git diff` and `git diff --staged` show changes. `git show` shows one commit.
- `git restore` discards uncommitted edits or unstages files.
- `git commit --amend` fixes the last local commit.
- `git reset` moves the branch back. `git revert` undoes a commit by adding a new one.
