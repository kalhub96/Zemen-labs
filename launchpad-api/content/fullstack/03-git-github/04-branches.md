---
title: Branches
minutes: 35
---
A branch is a separate line of work. It lets you build a new feature or fix a bug without touching the working version of the project. In this lesson you will create, switch, merge and delete branches, and learn the two kinds of merge.

## Why branches

Imagine your club website works. You want to add a contact page, but it will take three days. If you edit the main code directly, the site may be broken for those days. And if a teammate needs to fix a typo, they get your half finished work too.

With branches, each task has its own line. The `main` branch stays stable. When the work is ready you merge it back.

Technically a branch is just a small label that points to a commit. Creating one is instant and cheap, so make many.

## Seeing branches

```bash
git branch
```

```text
* main
```

The star marks the branch you are on. `git branch -a` also lists remote branches, and `git branch -v` shows the last commit of each.

`HEAD` is Git's pointer to the branch you are on right now.

## Creating and switching

Create a branch called `contact-page`:

```bash
git branch contact-page
```

It exists but you are still on `main`. Switch to it:

```bash
git switch contact-page
```

```text
Switched to branch 'contact-page'
```

Do both in one step with `-c` (create):

```bash
git switch -c contact-page
```

```text
Switched to a new branch 'contact-page'
```

Older tutorials use `git checkout contact-page` and `git checkout -b contact-page`. They still work. `switch` is newer and clearer.

> Tip: Name branches by the task, in lowercase with dashes: `login-form`, `fix-menu-typo`, `add-contact-page`. Avoid spaces.

To go back:

```bash
git switch main
```

> Note: When you switch branches, the files in your folder change to match that branch. Do not worry. Nothing is lost. Switch back and they return.

## Working on a branch

You are on `contact-page`. Create a file and commit it:

```bash
echo "Phone: 0911 000 000" > contact.txt
git add contact.txt
git commit -m "Add contact page"
git log --oneline --all --graph
```

```text
* 7c2d9e1 (HEAD -> contact-page) Add contact page
* 5d1e7a2 (main) Add juice to the menu
* 8b71d04 Add tea to the menu
```

Now switch to `main` and look at the folder:

```bash
git switch main
ls
```

```text
menu.txt
```

The file `contact.txt` is not there. It lives only on `contact-page`. That is isolation.

> Warning: If you have uncommitted changes that clash with the branch you want to switch to, Git refuses with `error: Your local changes to the following files would be overwritten by checkout`. Commit your work first, or use stash (a later lesson).

## Merging

**Merging** brings the work of one branch into another. Go to the branch that should receive the work, then run `git merge`:

```bash
git switch main
git merge contact-page
```

```text
Updating 5d1e7a2..7c2d9e1
Fast-forward
 contact.txt | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 contact.txt
```

Now `main` has `contact.txt`.

## Fast forward versus merge commit

There are two kinds of merge.

### Fast forward

This happened above. `main` had no new commits since you created the branch. Git simply moves the `main` label forward to the branch tip. The history stays a straight line.

```text
before:  A---B  (main)
              \
               C  (contact-page)

after:   A---B---C  (main, contact-page)
```

### Merge commit

Suppose that while you worked on `contact-page`, someone also added a commit to `main`. The histories split, so Git cannot just move a label. It makes a new commit with two parents, called a **merge commit**.

```text
before:       C  (contact-page)
             /
        A---B---D  (main)

after:        C-------
             /        \
        A---B---D------E  (main)
```

```bash
git switch main
git merge contact-page
```

Git opens an editor with the message `Merge branch 'contact-page'`. Save and close. Output:

```text
Merge made by the 'ort' strategy.
 contact.txt | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 contact.txt
```

To force a merge commit even when a fast forward is possible, use `git merge --no-ff contact-page`. Some teams like this because the history shows where each feature started and ended.

## Deleting branches

After a merge the branch is no longer needed:

```bash
git branch -d contact-page
```

```text
Deleted branch contact-page (was 7c2d9e1).
```

- `-d` deletes only if the branch is merged. It is the safe option.
- `-D` deletes even if the work is not merged. The commits may be lost.

You cannot delete the branch you are standing on. Switch to another branch first.

Rename a branch with `git branch -m old-name new-name`.

## Common mistakes

- **Committing on the wrong branch.** Always run `git status` or `git branch` before you start. It prints `On branch ...`. If you committed on `main` by mistake and have not pushed, create a branch at that point with `git branch feature-name`, then move `main` back with `git reset --hard HEAD~1`.
- **Merging in the wrong direction.** `git merge` merges the named branch into the current one. Switch to the receiving branch first.
- **Typo in the branch name.** `error: pathspec 'contact-pge' did not match any file(s) known to git` or `fatal: invalid reference`. Check names with `git branch`.
- **Deleting an unmerged branch.** `error: The branch 'x' is not fully merged.` Git protects you. Merge it first, or use `-D` only when you really want to throw it away.

## Try it

In `my-first-repo`:

1. Create a branch `feature-one` with `git switch -c feature-one`.
2. Add a file `one.txt`, then stage and commit it.
3. Switch to `main` and run `ls` (or `dir` on Windows). Notice `one.txt` is missing.
4. Merge `feature-one` into `main`.
5. Delete `feature-one` with `git branch -d`.
6. Run `git log --oneline --graph --all`.

Expected result: a straight line of commits and `one.txt` present on `main`. The branch list shows only `main`.

## Exercises

1. Create two branches from `main`, add a different file in each, then merge both into `main` one after another. What kind of merge was the second one?
2. Use `git merge --no-ff` for a feature branch and draw the log graph on paper.
3. Create a branch, then try to delete it with `-d` before merging. Read the message and explain it.

## Quick check

- What is a branch? Answer: A separate line of work, stored as a label that points to a commit.
- Which command creates a branch and switches to it? Answer: `git switch -c branch-name`
- When does Git do a fast forward merge? Answer: When the receiving branch has no new commits since the other branch was created.

## Recap

- Branches let you work on tasks in isolation while `main` stays stable.
- Use `git switch -c name` to create and `git switch name` to move.
- `git merge name` merges that branch into the one you are on.
- A fast forward just moves the label. A merge commit joins two diverged lines.
- Delete finished branches with `git branch -d name`.
