---
title: Your first repository
minutes: 30
---
A repository is a folder that Git watches. In this lesson you will create one, make your first commits and understand the three areas every change passes through. This is the daily loop of every Git user.

## Creating a repository with git init

Make a folder for a small club website and go inside it:

```bash
mkdir cafe-menu
cd cafe-menu
git init
```

```text
Initialized empty Git repository in /home/abebe/cafe-menu/.git/
```

- `mkdir cafe-menu` creates a new folder.
- `cd cafe-menu` moves into it.
- `git init` turns the folder into a repository.

Git created a hidden folder named `.git`. It holds the whole history. Never edit or delete it by hand. If you delete `.git`, the folder is no longer a repository and the history is gone.

> Note: You run `git init` once per project. Do not run it inside another repository.

## The three areas

This idea is the most important in Git. A file moves through three areas:

- **Working directory**: the normal files you see and edit.
- **Staging area** (also called the index): a waiting room where you choose what goes into the next commit.
- **Repository**: the saved history, stored in `.git`.

The flow looks like this:

```text
working directory  --git add-->  staging area  --git commit-->  repository
```

Why a waiting room? You may change five files but want to save only two of them as one clear step. Staging lets you choose.

## Checking state with git status

`git status` tells you what is going on. Use it often. It is safe and changes nothing.

```bash
git status
```

```text
On branch main

No commits yet

nothing to commit (create/copy files to use "git add" to track)
```

Now create a file:

```bash
echo "Coffee 30 birr" > menu.txt
git status
```

```text
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	menu.txt

nothing added to commit but untracked files present (use "git add" to track)
```

**Untracked** means Git sees the file but does not follow it yet.

> Tip: On Windows PowerShell, `echo` works the same. You can also create the file in any editor and save it in the folder.

## Staging with git add

```bash
git add menu.txt
git status
```

```text
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
	new file:   menu.txt
```

The file is now staged. Git will include it in the next commit.

Variations of `git add`:

- `git add file1.txt file2.txt` stages several named files.
- `git add .` stages everything in the current folder and below.
- `git add -A` stages all changes in the whole repository, including deletions.
- `git add *.css` stages all CSS files in the current folder.

> Warning: `git add .` is fast but it also stages files you did not mean to include. Run `git status` first to see what is there.

## Saving with git commit

A commit saves the staged files with a message that says what you did.

```bash
git commit -m "Add first menu item"
```

```text
[main (root-commit) 3f2a9c1] Add first menu item
 1 file changed, 1 insertion(+)
 create mode 100644 menu.txt
```

Reading the output:

- `main` is the branch.
- `root-commit` means this is the very first commit.
- `3f2a9c1` is the start of the commit id. Every commit has a unique id called a hash.
- `1 file changed, 1 insertion(+)` summarises the change.

Check the state again:

```text
On branch main
nothing to commit, working tree clean
```

**Working tree clean** means your files and the last commit are the same.

### What if you forget -m

If you run `git commit` alone, Git opens a text editor for the message. In Vim, press `i` to type, then press Esc and type `:wq` and Enter to save and quit. To avoid this, always use `-m "message"` for now.

## The normal cycle: edit, add, commit

Add a second line and see how Git reports a change in a tracked file:

```bash
echo "Tea 20 birr" >> menu.txt
git status
```

```text
On branch main
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   menu.txt

no changes added to commit (use "git add" and/or "git commit -a")
```

The `>>` adds to the file. A single `>` would replace it.

Now stage and commit:

```bash
git add menu.txt
git commit -m "Add tea to the menu"
```

```text
[main 8b71d04] Add tea to the menu
 1 file changed, 1 insertion(+)
```

A shortcut for files Git already tracks is `git commit -am "message"`. The `-a` stages all modified tracked files for you. It does not include new untracked files.

## Seeing your commits

```bash
git log --oneline
```

```text
8b71d04 Add tea to the menu
3f2a9c1 Add first menu item
```

The newest commit is on top. The next lesson explores history in depth.

## Common mistakes

- **Running git commands outside a repository.** The error is `fatal: not a git repository (or any of the parent directories): .git`. Use `cd` to go into your project folder, or run `git init`.
- **Committing with nothing staged.** The message is `nothing added to commit but untracked files present` or `no changes added to commit`. Run `git add` first.
- **Editing a file after git add and forgetting to add again.** The commit contains the old version. `git status` then shows the file twice: once as staged and once as modified. Run `git add` again.
- **Vague messages like "update" or "stuff".** In a month nobody knows what they mean. Write what changed: "Add tea to the menu".
- **Running git init in your home folder by mistake.** Git then tracks everything. Delete the `.git` folder in that location and start again in the right folder.

## Try it

On your own machine:

1. Create a folder `my-first-repo` and run `git init` inside it.
2. Create `notes.txt` with one line of text. Stage and commit it with the message `Add first note`.
3. Add a second line to `notes.txt`. Run `git status` and read the output.
4. Stage and commit it with the message `Add second note`.
5. Run `git log --oneline`.

Expected result: two lines of output, each with a short id and your message, newest first. `git status` ends with `working tree clean`.

## Exercises

1. Create two files, stage only one, and run `git status`. Describe what Git shows for each file.
2. Change a file, run `git add`, then change it again. Run `git status` and explain why the file appears in two sections.
3. Find out what `git add -p` does by running `git add --help` and reading the description. Try it on a file with two separate changes.

## Quick check

- What are the three areas in Git? Answer: The working directory, the staging area and the repository.
- Which command shows which files are changed, staged or untracked? Answer: `git status`
- What does `git add` do? Answer: It moves changes from the working directory into the staging area, ready for the next commit.

## Recap

- `git init` makes a folder a repository by creating the hidden `.git` folder.
- A file moves from the working directory to staging with `git add`, then to the repository with `git commit`.
- `git status` shows untracked, modified and staged files. Use it often.
- Commit messages should say what changed. Use `git commit -m "message"`.
- `git log --oneline` shows your commits, newest first.
