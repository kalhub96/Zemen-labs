---
title: Merge conflicts
minutes: 35
---
A merge conflict happens when Git cannot decide how to combine two changes. It looks scary the first time, but it is a normal part of teamwork and easy to fix once you can read the markers. In this lesson you will cause a conflict on purpose and solve it step by step.

## Why conflicts happen

Git merges automatically when branches change different files, or different lines of the same file. A conflict happens when both branches changed the same lines, or one branch changed a file that the other deleted.

Example: two students edit line 1 of `menu.txt`. One changes the price to 35, the other to 40. Git cannot know which is right. It asks you.

> Note: A conflict is not an error in your repository. Nothing is broken. Git is waiting for a human decision.

## Creating a conflict on purpose

Start on `main` with a file `menu.txt` containing one line:

```text
Coffee 30 birr
```

Create a branch and change the price:

```bash
git switch -c price-35
```

Edit the line to `Coffee 35 birr`, then:

```bash
git commit -am "Set coffee price to 35"
```

Go back to `main` and change the same line differently:

```bash
git switch main
```

Edit the line to `Coffee 40 birr`, then:

```bash
git commit -am "Set coffee price to 40"
```

Now merge:

```bash
git merge price-35
```

```text
Auto-merging menu.txt
CONFLICT (content): Merge conflict in menu.txt
Automatic merge failed; fix conflicts and then commit the result.
```

## Reading the status

```bash
git status
```

```text
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   menu.txt
```

`both modified` tells you which files need your attention.

## Reading conflict markers

Open `menu.txt` in your editor. Git has written both versions into the file:

```text
<<<<<<< HEAD
Coffee 40 birr
=======
Coffee 35 birr
>>>>>>> price-35
```

- `<<<<<<< HEAD` starts the conflict. Below it is your current branch version (here `main`).
- `=======` is the divider.
- Below the divider is the version from the branch you are merging in (`price-35`).
- `>>>>>>> price-35` ends the conflict.

> Tip: Editors like Visual Studio Code show buttons above each conflict: Accept Current Change, Accept Incoming Change and Accept Both Changes. They only edit the text for you.

## Resolving a conflict

Follow these four steps:

1. Open the file and find the markers.
2. Decide the final text. Keep one side, keep both, or write something new.
3. Delete all three marker lines (`<<<<<<<`, `=======`, `>>>>>>>`).
4. Save, stage and commit.

Suppose the team agrees on 35. The file must become:

```text
Coffee 35 birr
```

Then run:

```bash
git add menu.txt
git commit
```

Git opens the editor with a ready message `Merge branch 'price-35'`. Save and close:

```text
[main 2b6f1a8] Merge branch 'price-35'
```

Check with `git log --oneline --graph`:

```text
*   2b6f1a8 Merge branch 'price-35'
|\
| * c41d7e3 Set coffee price to 35
* | 9a0b5d2 Set coffee price to 40
|/
* 3f2a9c1 Add first menu item
```

### Conflicts with several parts

A file can have many conflict blocks. Fix every one. To search for any marker left behind, search the project for `<<<<<<<`.

```bash
git diff --name-only --diff-filter=U
```

```text
menu.txt
```

This lists files that are still unresolved.

> Warning: Never commit a file that still contains `<<<<<<<` markers. The program or page will break.

## Aborting a merge

If you feel lost, you can cancel and return to the state before the merge:

```bash
git merge --abort
```

Nothing changes in your branches. You can try again later, or first talk with your teammate.

## Avoiding conflicts

You cannot avoid all conflicts, but you can have fewer:

- Pull the latest changes often.
- Keep branches small and short lived.
- Talk with your team about who edits which files.
- Do not reformat whole files, because that changes every line.

## Common mistakes

- **Leaving markers in the file.** The code stops working, for example with `SyntaxError: Unexpected token '<<'`. Search for `<<<<<<<`.
- **Forgetting git add after fixing.** `git commit` says `error: Committing is not possible because you have unmerged files.` Run `git add file` first.
- **Choosing a side without reading.** You may delete a teammate's work. Read both sides and, if unsure, ask them.
- **Panic and deleting the folder.** Use `git merge --abort` instead. It is safe.

## Try it

Do the whole exercise yourself in a new repository:

1. Create `menu.txt` with `Coffee 30 birr` and commit it on `main`.
2. Create branch `price-35`, change the price to 35 and commit.
3. Switch to `main`, change the price to 40 and commit.
4. Run `git merge price-35` and confirm the conflict message.
5. Edit the file to `Coffee 35 birr`, remove the markers, then `git add` and `git commit`.
6. Run `git log --oneline --graph`.

Expected result: a graph with a merge commit that has two parents, and `git status` says `working tree clean`.

## Exercises

1. Repeat the conflict, but this time run `git merge --abort`. Confirm with `git status` that nothing is left.
2. Make a conflict in a file with three lines, where two of the lines conflict. Resolve both blocks.
3. Resolve a conflict by keeping both versions as two separate lines, for example `Coffee 35 birr (small)` and `Coffee 40 birr (large)`.

## Quick check

- What causes a merge conflict? Answer: Two branches changed the same lines of a file, or one changed what the other deleted, so Git cannot choose.
- What do the lines `<<<<<<<`, `=======` and `>>>>>>>` mean? Answer: They mark the start of your version, the divider and the end of the incoming version.
- How do you cancel a merge that has conflicts? Answer: `git merge --abort`

## Recap

- Conflicts happen when changes overlap. They are normal in teamwork.
- `git status` lists files marked `both modified`.
- Edit the file, remove all markers, keep the correct text.
- Finish with `git add` then `git commit`.
- Use `git merge --abort` to go back to before the merge.
