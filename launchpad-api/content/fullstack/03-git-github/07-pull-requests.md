---
title: Pull requests and code review
minutes: 35
---
A pull request (PR) is a request on GitHub to merge your branch into another branch, with a place for teammates to read and discuss the changes first. It is how almost every team adds code. In this lesson you will open a PR, review one and keep your branch current.

## Two ways to collaborate

### Branch workflow

Everyone on the team has permission to push to the same repository. Each person creates a branch, pushes it, and opens a PR into `main`. This is common inside clubs and companies.

### Fork workflow

You have no permission to push to the project. A **fork** is your own copy of someone else's repository on GitHub. You push to your fork and open a PR from the fork to the original. This is how open source projects accept help from strangers.

- Use a branch when you are a member of the repository.
- Use a fork when you are an outside contributor.

## The branch workflow step by step

1. Update `main`:

```bash
git switch main
git pull
```

2. Create a branch for your task:

```bash
git switch -c add-events-page
```

3. Work and commit:

```bash
git add .
git commit -m "Add events page with first two events"
```

4. Push the branch to GitHub:

```bash
git push -u origin add-events-page
```

```text
remote: Create a pull request for 'add-events-page' on GitHub by visiting:
remote:      https://github.com/yourname/club-site/pull/new/add-events-page
To https://github.com/yourname/club-site.git
 * [new branch]      add-events-page -> add-events-page
```

## Opening a pull request

On the repository page, GitHub shows a yellow bar with the button Compare and pull request. Click it.

Fill in:

- **Title**: a short sentence, like `Add events page`.
- **Description**: what you changed and why, and how to check it. Example: `Adds events.html with the first two events. Open the file in a browser to see it.`
- **Reviewers**: choose a teammate on the right side.
- Base branch must be `main` and compare branch your branch.

Click Create pull request.

> Tip: Keep PRs small. One idea per PR. A reviewer can check 50 lines well, but 800 lines get a quick glance.

You can write `Closes #12` in the description. When the PR is merged, GitHub closes issue number 12 for you. An **issue** is a task or bug report on GitHub.

## Reviewing a pull request

As a reviewer open the Files changed tab. Green lines were added, red lines were removed.

- Hover over a line and click the plus icon to leave a comment on that line.
- Choose Start a review to collect comments, then press Finish your review.
- Pick one result: Comment, Approve or Request changes.

What to look for:

- Does the change do what the title says?
- Are names and messages clear?
- Are there leftover test lines, passwords or large unrelated files?
- Can you run it and see it work?

Good review manners:

- Be kind and specific. Say `This loop could use a clearer name` and not `This is bad`.
- Ask questions instead of giving orders.
- Praise good parts.

As the author, reply to comments, push more commits to the same branch and the PR updates by itself:

```bash
git add .
git commit -m "Rename variable as suggested"
git push
```

## Merging the pull request

When the PR is approved and checks pass, press the merge button. GitHub offers three styles:

- **Create a merge commit**: keeps all commits and adds a merge commit.
- **Squash and merge**: combines all commits of the PR into one commit on `main`. The history stays short.
- **Rebase and merge**: puts your commits on top of `main` in a straight line.

If you are unsure, pick Squash and merge. After merging, click Delete branch on GitHub, then clean up locally:

```bash
git switch main
git pull
git branch -d add-events-page
```

## Keeping your branch up to date

While your PR is open, `main` may move forward. If GitHub says `This branch has conflicts that must be resolved`, bring the new changes into your branch:

```bash
git switch add-events-page
git fetch origin
git merge origin/main
```

Fix conflicts as in the last lesson, then commit and push:

```bash
git push
```

The PR updates and the conflict warning disappears.

## The fork workflow step by step

1. Click Fork on the original repository page. GitHub creates a copy under your account.
2. Clone your fork:

```bash
git clone https://github.com/yourname/club-site.git
cd club-site
```

3. Add the original repository as a second remote, usually named `upstream`:

```bash
git remote add upstream https://github.com/clubowner/club-site.git
```

4. Work on a branch, push to your fork (`origin`) and open a PR from your fork to the original.
5. To get the latest original changes into your copy:

```bash
git fetch upstream
git switch main
git merge upstream/main
git push origin main
```

## Common mistakes

- **Opening a PR from main.** Your later work keeps joining the same PR. Always use a new branch per task.
- **PR against the wrong base.** If the diff shows hundreds of files, check that the base branch is correct.
- **Pushing straight to main.** If branch protection is on you will see `remote: error: GH006: Protected branch update failed`. Use a branch and a PR.
- **Giant PRs.** Reviewers give up. Split the work.
- **Taking comments personally.** Review is about the code, not about you.

## Try it

Work with a friend if you can. If you are alone, use two accounts or just do the author side.

1. In your `git-practice` repository create a branch `add-about`.
2. Add `about.txt`, commit and run `git push -u origin add-about`.
3. Open a PR on GitHub with a clear title and a description.
4. On the Files changed tab add one comment on a line.
5. Merge with Squash and merge, then delete the branch on GitHub.
6. Locally run `git switch main`, `git pull` and `git branch -d add-about`.

Expected result: `about.txt` appears on `main` after the pull, and `git branch` lists only `main`.

## Exercises

1. Write a good PR description for a change that fixes a typo in the menu.
2. Make two PRs that edit the same line. Merge one, then fix the conflict in the other.
3. Fork a public practice repository of a friend and open a PR to it.

## Quick check

- What is a pull request? Answer: A request on GitHub to merge one branch into another, with room for review and discussion.
- When do you use a fork instead of a branch? Answer: When you do not have permission to push to the original repository.
- How do you update a PR after review comments? Answer: Commit on the same branch and push. The PR updates by itself.

## Recap

- A pull request lets the team review changes before they reach `main`.
- Use the branch workflow inside a team and the fork workflow for outside projects.
- Keep PRs small, with a clear title and description.
- Reviewers read the Files changed tab and choose Comment, Approve or Request changes.
- Merge into your branch with `git merge origin/main` to fix a stale PR.
