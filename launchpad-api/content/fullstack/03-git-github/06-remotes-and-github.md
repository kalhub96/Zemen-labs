---
title: Remotes and GitHub
minutes: 40
---
So far your repository lives only on your computer. A remote copy lets you back it up and share it with a team. In this lesson you will make a GitHub account, create a repository, connect it, and use `push`, `pull`, `fetch` and `clone`.

## What is a remote

A **remote** is another copy of your repository stored on a server. GitHub is the most common place. Each remote has a short name. The usual name for the main one is `origin`.

Your local repository and the remote do not sync by themselves. You send commits with `push` and receive commits with `pull` or `fetch`.

## Create a GitHub account and repository

1. Go to github.com and choose Sign up. Use an email you can read, and a simple username. Employers may see it one day.
2. Verify your email.
3. Click the plus icon at the top right and choose New repository.
4. Type a name, for example `cafe-menu`. Choose Public or Private.
5. Do not tick the options to add a README, .gitignore or license, because you already have a local project.
6. Click Create repository.

GitHub shows a page with the repository address. It has two forms:

- HTTPS: `https://github.com/yourname/cafe-menu.git`
- SSH: `git@github.com:yourname/cafe-menu.git`

## Connecting and pushing

Inside your local project run:

```bash
git remote add origin https://github.com/yourname/cafe-menu.git
git remote -v
```

```text
origin  https://github.com/yourname/cafe-menu.git (fetch)
origin  https://github.com/yourname/cafe-menu.git (push)
```

- `git remote add origin URL` saves the address under the name `origin`.
- `git remote -v` lists remotes. The `-v` means verbose.

Now send your commits:

```bash
git push -u origin main
```

```text
Enumerating objects: 9, done.
Counting objects: 100% (9/9), done.
Writing objects: 100% (9/9), 712 bytes | 712.00 KiB/s, done.
To https://github.com/yourname/cafe-menu.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

`-u` links your local `main` to `origin/main`. After this, plain `git push` and `git pull` are enough. Refresh the GitHub page and you will see your files.

## Authentication: HTTPS token or SSH key

GitHub no longer accepts your account password for Git commands. You need one of two options.

### Option 1: HTTPS with a personal access token

1. On GitHub open Settings, then Developer settings, then Personal access tokens.
2. Generate a new token. Give it a name and an expiry date, and allow access to repositories.
3. Copy the token once. GitHub will not show it again.
4. When Git asks for a password during push, paste the token. The username is your GitHub username.

Git on Windows and macOS usually stores it for you, so you type it once.

### Option 2: SSH key

An SSH key is a pair of files. The private key stays on your computer. The public key goes to GitHub.

```bash
ssh-keygen -t ed25519 -C "abebe@example.com"
```

Press Enter to accept the default file location. A passphrase is recommended. This creates two files in the `.ssh` folder: `id_ed25519` (private) and `id_ed25519.pub` (public).

Show the public key and copy it:

```bash
cat ~/.ssh/id_ed25519.pub
```

On GitHub open Settings, then SSH and GPG keys, then New SSH key. Paste the whole line and save. Test it:

```bash
ssh -T git@github.com
```

```text
Hi yourname! You've successfully authenticated, but GitHub does not provide shell access.
```

Then use the SSH address for the remote. If you already added the HTTPS one, change it:

```bash
git remote set-url origin git@github.com:yourname/cafe-menu.git
```

> Warning: Never share the private key file or the token. Anyone who has it can act as you.

> Tip: HTTPS with a token is easier to start. SSH is more convenient later because it never asks for a password.

## Clone: copying a repository

`git clone` downloads a full copy, with all history, and sets up `origin` for you.

```bash
git clone https://github.com/yourname/cafe-menu.git
cd cafe-menu
```

```text
Cloning into 'cafe-menu'...
remote: Enumerating objects: 9, done.
Receiving objects: 100% (9/9), done.
```

It creates a new folder named after the repository. To choose another folder name, add it at the end: `git clone URL my-folder`.

## Push, fetch and pull

- `git push` uploads your new local commits to the remote.
- `git fetch` downloads new commits from the remote but does not change your files. It updates `origin/main`, a read only marker of where the remote is.
- `git pull` is fetch plus merge. It downloads and merges into your current branch.

Typical daily rhythm:

```bash
git pull
git add .
git commit -m "Describe the change"
git push
```

Check how you compare with the remote:

```bash
git status
```

```text
On branch main
Your branch is ahead of 'origin/main' by 2 commits.
  (use "git push" to publish your local commits)
```

Other possible messages are `behind` (run `git pull`), `up to date`, and `have diverged` (both sides have new commits, so you must pull and merge).

> Note: Fetch is the careful option. You can read what changed with `git log origin/main` before you decide to merge.

## Common mistakes

- **Push rejected.** The message is `! [rejected] main -> main (fetch first)` or `non-fast-forward`. Someone pushed before you. Run `git pull`, fix conflicts if any, and push again.
- **Authentication failed.** `remote: Support for password authentication was removed` or `fatal: Authentication failed`. Use a personal access token or an SSH key, not your account password.
- **Wrong remote address.** `fatal: repository 'https://github.com/yourname/cafe-menu.git/' not found`. Check spelling and whether the repository is private. Use `git remote -v`.
- **Remote origin already exists.** `error: remote origin already exists.` Use `git remote set-url origin NEWURL` instead of `add`.
- **Cloning inside another repository.** Do not clone into a folder that is already a repository.

## Try it

1. Create a GitHub account and a new empty repository named `git-practice`.
2. In `my-first-repo` run `git remote add origin` with your repository address.
3. Run `git push -u origin main`. Authenticate with a token or SSH key.
4. On the GitHub page click the file `notes.txt` and press the pencil icon to edit. Commit the change on GitHub.
5. Back in your terminal run `git pull`, then `git log --oneline`.

Expected result: your terminal shows `Fast-forward` after `git pull`, and the log has a new commit made on GitHub at the top.

## Exercises

1. Clone your repository into a second folder, make a commit there and push. Then pull the change in the first folder.
2. Run `git fetch`, then compare `git log main` and `git log origin/main`. What differs?
3. Add a README.md on GitHub, then try to push from your computer without pulling. Read the rejected message and fix it.

## Quick check

- What is `origin`? Answer: The usual name of the main remote, the address of your repository on GitHub.
- What is the difference between `fetch` and `pull`? Answer: Fetch only downloads new commits. Pull downloads and merges them into your branch.
- Why does `git push -u origin main` use `-u`? Answer: It links your local branch to the remote one, so later `git push` and `git pull` need no extra words.

## Recap

- A remote is a copy of the repository on a server. `origin` is the usual name.
- Connect with `git remote add origin URL` and upload with `git push -u origin main`.
- GitHub needs a personal access token (HTTPS) or an SSH key. Not your password.
- `git clone` copies a repository. `git fetch` downloads. `git pull` downloads and merges.
- If a push is rejected, pull first, resolve conflicts and push again.
