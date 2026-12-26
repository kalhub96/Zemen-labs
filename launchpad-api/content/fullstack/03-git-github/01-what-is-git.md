---
title: What version control is and installing Git
minutes: 25
---
Git is a tool that records every change you make to your files, so you can go back in time, compare versions and work with other people without overwriting their work. Almost every software team in the world uses it. In this lesson you will understand why, install Git on your computer and set it up.

## The problem Git solves

Imagine you write a report for a course. You save copies like this:

```text
report.docx
report-final.docx
report-final-2.docx
report-final-REAL.docx
report-final-REAL-sent.docx
```

This is messy. You do not know what changed between the files. If you and a friend edit the same report, you must merge two copies by hand.

A **version control system** (VCS) fixes this. It keeps one project and remembers every change as a numbered step. Git is the most popular VCS.

With Git you can:

- See what changed, when and who changed it.
- Go back to any earlier state of the project.
- Try a new idea on a separate line of work without breaking the working code.
- Combine the work of many people.

> Note: Git works with any text file, but it is best with source code. That is why programmers use it every day.

## Key words you will meet

- **Repository** (or repo): a project folder that Git tracks. It holds your files and their full history.
- **Commit**: one saved step in the history. Like a snapshot of the project with a short message.
- **Branch**: a separate line of work inside a repository.
- **Remote**: a copy of the repository on another computer, for example on GitHub.
- **Clone**: download a full copy of a remote repository.

## Git and GitHub are different things

- **Git** is a program that runs on your own computer. It works without internet.
- **GitHub** is a website that stores Git repositories online. It adds sharing, code review and project tools.

Other websites do the same job as GitHub, such as GitLab and Bitbucket. The Git commands you learn work with all of them.

> Tip: Think of Git as a camera that takes photos of your project. GitHub is the online album where you share the photos.

## Installing Git

First check whether Git is already installed. Open a terminal (on Windows, use Command Prompt or PowerShell) and type:

```bash
git --version
```

If it is installed you will see something like this:

```text
git version 2.45.1
```

Your number may be different. Any version 2.30 or newer is fine. If you see `command not found` or `'git' is not recognized`, install it.

### Windows

1. Go to the official site git-scm.com and download Git for Windows.
2. Run the installer. You can accept the default options. When it asks for the default editor you may choose Notepad or Visual Studio Code.
3. When it asks about the name of the initial branch, choose "Override the default branch name" and type `main`.
4. Finish the install. You now have Git Bash, a terminal that understands the commands in this course. PowerShell also works.

### macOS

Open Terminal and run:

```bash
git --version
```

If Git is missing, macOS offers to install the Command Line Tools. Click Install. Another way is Homebrew:

```bash
brew install git
```

### Linux

On Ubuntu or Debian:

```bash
sudo apt update
sudo apt install git
```

On Fedora:

```bash
sudo dnf install git
```

After the install, close the terminal and open a new one. Run `git --version` again to check.

> Warning: If you installed Git but the terminal still says it is not found, you probably need to close and reopen the terminal.

## First time setup with git config

Every commit records who made it. So tell Git your name and email once. These commands use `--global`, which means the setting is saved for your whole user account and applies to every repository.

```bash
git config --global user.name "Abebe Kebede"
git config --global user.email "abebe@example.com"
```

Use your real name and the email you will use for GitHub. Keep the quotes around the name.

Next set the default branch name for new repositories. Older Git used `master`. Today most projects use `main`.

```bash
git config --global init.defaultBranch main
```

You can also choose your editor. For Visual Studio Code:

```bash
git config --global core.editor "code --wait"
```

Now check your settings:

```bash
git config --list
```

```text
user.name=Abebe Kebede
user.email=abebe@example.com
init.defaultbranch=main
core.editor=code --wait
```

You may see more lines. That is normal. To read one value only:

```bash
git config user.name
```

```text
Abebe Kebede
```

### Where settings live

Git has three levels of settings. The most specific one wins.

- `--system`: for all users of the computer.
- `--global`: for your user account. This is the one you will use.
- `--local`: for one repository only. It is the default when you run `git config` inside a repository without a flag.

> Tip: If you share a computer in a lab, use `--local` inside your project folder instead of `--global`. Then your name does not stay on the shared account.

## Getting help

Git has built in help. Try these:

```bash
git help commit
git commit --help
git commit -h
```

The first two open the full manual. The last prints a short list of options in the terminal.

## Common mistakes

- **Forgetting the quotes around a name with spaces.** Running `git config --global user.name Abebe Kebede` gives `error: key does not contain a section` or sets only the first word. Fix it with quotes.
- **Using a different email than on GitHub.** Your commits will not be linked to your GitHub profile. Use the same email, or the private no-reply email that GitHub offers in its settings.
- **Typing `git` commands in the wrong program.** Commands such as `git --version` go in the terminal, not in Python or Node. If you see `SyntaxError`, you are inside another program. Type `exit()` or press Ctrl+D.
- **Skipping the setup.** Git will still work, but the first commit may fail with `Author identity unknown` and `Please tell me who you are`. Run the two `git config` commands above.

## Try it

On your own machine do these steps in order:

1. Install Git if needed and run `git --version`.
2. Set your name, email and default branch with `git config --global`.
3. Run `git config --list`.
4. Run `git config user.email`.

Expected result: the last command prints exactly the email you set. The full list shows `user.name`, `user.email` and `init.defaultbranch`.

## Exercises

1. Write in your own words what a repository and a commit are.
2. Change your global name to a new value, then print it with `git config user.name` to check it.
3. Find out which three levels of config exist and which file stores `--global` settings. Hint: run `git config --global --list --show-origin`.

## Quick check

- What is the difference between Git and GitHub? Answer: Git is the program on your computer that tracks changes. GitHub is a website that stores Git repositories online.
- Which command prints the installed Git version? Answer: `git --version`
- What does `--global` do in `git config`? Answer: It saves the setting for your whole user account, for all repositories.

## Recap

- Version control records every change so you can compare, go back and collaborate.
- Git runs on your computer. GitHub hosts repositories online.
- A repository holds files and history. A commit is one saved step.
- Install Git for Windows, macOS or Linux and check it with `git --version`.
- Set `user.name`, `user.email` and `init.defaultBranch` once with `git config --global`.
