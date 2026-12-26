---
title: Containers and installing Docker
minutes: 30
---
A **container** is a way to run a program together with everything it needs, in a small isolated box. Docker is the tool that builds and runs these boxes. In this lesson you will learn what containers are, how they differ from virtual machines, why developers use them, and you will install Docker and run your first container.

## The problem containers solve

Every student has heard this sentence: "It works on my machine." Your Node API runs on your laptop with Node 22. Your friend has Node 18 and gets errors. The server has no Node at all. The database version is different everywhere.

The cause is that a program depends on more than its own code. It depends on:

- the language runtime, such as Node
- libraries and their versions
- system tools and settings
- environment variables and files

A container packs the program and all these dependencies into one unit. The unit runs the same way on your laptop, on your teammate's laptop and on a server.

Three words you will see all the time:

- **Image**: a read only package. It holds your code, Node and all libraries. It is like a recipe or an installer.
- **Container**: a running instance of an image. It is like the meal cooked from the recipe. You can start many containers from one image.
- **Registry**: a website that stores images so people can download them. Docker Hub is the main public one.

> Note: You will build your own images from lesson 3. In this lesson and the next you will only use images made by others.

## Containers versus virtual machines

A **virtual machine** (VM) pretends to be a whole computer. It has its own full operating system, its own kernel and its own virtual hardware. VirtualBox and VMware are VM tools. A VM needs gigabytes of disk and a minute to boot.

A container does not carry an operating system kernel. It shares the kernel of the host computer, but it gets its own view of files, processes and network. The Linux kernel provides this isolation with features called **namespaces** (what a process can see) and **cgroups** (how much CPU and memory it can use).

Compare them with simple lists.

Virtual machine:

- Includes a full guest operating system
- Size is usually gigabytes
- Starts in tens of seconds or minutes
- Strong isolation
- You can run Windows on a Linux host

Container:

- Shares the host kernel
- Size is often tens or hundreds of megabytes
- Starts in under a second
- Good isolation, but weaker than a VM
- Linux containers need a Linux kernel

> Note: Docker on Windows and macOS runs a small hidden Linux VM and puts your containers inside it. So you still get Linux containers, and you never have to manage that VM yourself.

## Why developers use Docker

- **Same environment everywhere.** The image is the same on every machine.
- **Easy setup.** A new teammate runs one command instead of installing Node, PostgreSQL and Redis by hand.
- **Clean computer.** Delete a container and nothing is left behind on your system.
- **Easy deployment.** The server only needs Docker. It does not need Node or your libraries.
- **Many versions side by side.** Run PostgreSQL 15 and PostgreSQL 17 at the same time on different ports.

## Installing Docker

Docker has two parts. The **Docker Engine** is the background service (the daemon) that does the work. The **Docker CLI** is the `docker` command you type. We use Docker 27 and Compose v2 in this course. Compose v2 is included with the install, and you run it as `docker compose` with a space.

### Windows

1. Check that your PC supports virtualization. Open Task Manager, go to Performance, then CPU, and look for "Virtualization: Enabled". If it says Disabled, turn it on in the BIOS settings.
2. Install WSL 2 (Windows Subsystem for Linux). Open PowerShell as Administrator and run `wsl --install`. Restart the computer.
3. Download Docker Desktop for Windows from the official site docker.com and run the installer. Keep the option "Use WSL 2 instead of Hyper-V" selected.
4. Start Docker Desktop and wait until the whale icon says the engine is running.

### macOS

1. Download Docker Desktop for Mac. Choose Apple chip or Intel chip to match your Mac.
2. Open the downloaded `.dmg` file and drag Docker to Applications.
3. Open Docker from Applications and accept the permission requests.

### Linux (Ubuntu)

On Ubuntu you can install Docker Engine directly. The official convenience script is the fastest way for learning:

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

Then allow your user to run Docker without `sudo`:

```bash
sudo usermod -aG docker $USER
newgrp docker
```

`usermod -aG docker $USER` adds your user to the `docker` group. `newgrp docker` applies the change to the current terminal. Logging out and in also works.

> Warning: Anyone in the `docker` group can become root on that machine. Only add users you trust.

### Low resources tip

Docker Desktop uses a lot of memory. If your laptop has 4 GB of RAM, close the browser tabs and other heavy programs first. On Windows you can limit WSL memory with a `.wslconfig` file in your user folder. If Desktop is too heavy, a Linux VM or a cheap server with only Docker Engine also works well.

## Checking the install

Open a terminal (PowerShell, Terminal or bash) and run:

```bash
docker version
```

```text
Client:
 Version:           27.3.1
 API version:       1.47
 Go version:        go1.22.7
 OS/Arch:           linux/amd64

Server: Docker Engine - Community
 Engine:
  Version:          27.3.1
  API version:      1.47 (minimum version 1.24)
```

Your numbers may differ a little. The important part is that you see both a `Client` section and a `Server` section. The client is the command. The server is the engine. If the server part is missing, the engine is not running.

More checks:

```bash
docker --version
docker compose version
docker info
```

```text
Docker version 27.3.1, build ce12230
Docker Compose version v2.29.7
```

`docker info` prints a long report: number of containers, images, storage driver, memory and more. It is useful when something is wrong.

## Your first container

Run the official test image:

```bash
docker run hello-world
```

```text
Unable to find image 'hello-world:latest' locally
latest: Pulling from library/hello-world
c1ec31eb5944: Pull complete
Digest: sha256:d211f485f2dd1dee407a80973c8f129f00d54604d2c90732e8e320e5038a99de
Status: Downloaded newer image for hello-world:latest

Hello from Docker!
This message shows that your installation appears to be working correctly.
```

Here is what happened, step by step:

1. The CLI asked the engine to run an image called `hello-world`.
2. The engine looked for it on your computer and did not find it (`Unable to find image`).
3. It downloaded (**pulled**) the image from Docker Hub.
4. It created a container from the image and started it.
5. The program inside printed the message and ended. The container stopped.

Run the same command again. The pull lines are gone, because the image is now stored locally and the output starts directly with `Hello from Docker!`.

### A more useful second container

```bash
docker run --rm alpine echo "Hello from Alpine Linux"
```

```text
Hello from Alpine Linux
```

`alpine` is a tiny Linux image of about 8 MB. Everything after the image name is the command to run inside the container. `--rm` deletes the container as soon as it stops, so it leaves nothing behind.

## Common mistakes

1. The engine is not running. Error: `Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?` On Windows and macOS open Docker Desktop and wait. On Linux run `sudo systemctl start docker`.
2. Permission problem on Linux. Error: `permission denied while trying to connect to the Docker daemon socket`. Add your user to the `docker` group as shown above, or use `sudo`.
3. Virtualization is off. Docker Desktop says `Hardware assisted virtualization and data execution protection must be enabled in the BIOS`. Enable virtualization in the BIOS.
4. Using the old command `docker-compose`. Compose v2 is `docker compose` with a space. Error if missing: `docker: 'compose' is not a docker command`.

## Try it

On your own machine:

1. Run `docker version` and find the client and server version numbers.
2. Run `docker run hello-world` twice. Notice what is different in the second run.
3. Run `docker run --rm alpine cat /etc/os-release` and read the first line.

You should see `NAME="Alpine Linux"`. That is the operating system inside the container, even if your laptop runs Windows.

## Exercises

1. Run `docker run --rm alpine echo "my name is <your name>"`.
2. Run `docker run --rm alpine uname -r` and compare the number with `uname -r` on your Linux host or in WSL. What do you notice about the kernel?
3. Write five lines in your own words that explain the difference between an image and a container.

## Quick check

- What does a container share with the host that a VM does not? Answer: The operating system kernel.
- What is the difference between an image and a container? Answer: An image is a read only package. A container is a running instance made from it.
- Which command shows both the client and server versions? Answer: `docker version`.

## Recap

- A container packs a program and its dependencies so it runs the same everywhere.
- Containers share the host kernel, so they are smaller and faster than virtual machines.
- Docker Desktop is the easy install on Windows and macOS. Linux uses Docker Engine.
- `docker version` should show both a Client and a Server section.
- `docker run hello-world` pulls an image, creates a container and runs it.
