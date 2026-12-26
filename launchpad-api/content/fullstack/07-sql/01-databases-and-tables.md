---
title: Databases and Tables
minutes: 30
---
A database is an organised place to keep data so that you can find it, change it and trust it. Almost every real app, from a university portal to a bus ticket system, stores its data in one. In this lesson you will learn what a relational database is, how tables, rows and columns work, which data types exist, what a primary key is, and how to install PostgreSQL and run your first commands in `psql`.

All SQL in this course is written in PostgreSQL style. Where SQLite or MySQL differ in a way that matters, a note tells you.

## What is a database

A **database** is a collection of data stored on a computer in a structured way. A **database management system** (DBMS) is the program that stores the data and answers your questions. PostgreSQL, MySQL, SQLite, and SQL Server are all DBMSs. People often say "database" for both.

A **relational database** keeps data in **tables**. Tables can be linked to each other through shared values. This idea is called the relational model. The language you use to talk to a relational database is **SQL**, which stands for Structured Query Language. People say "sequel" or "S Q L". Both are fine.

Why not just use a spreadsheet or a JSON file?

- A database lets many users read and write at the same time without breaking the data.
- It checks rules for you, for example that every student has a name.
- It finds one row among millions of rows in milliseconds.

Throughout this course you will build one example: a campus club database. It has students, clubs, which students belong to which clubs, and the events the clubs hold.

## Tables, rows and columns

A **table** stores one kind of thing. A **row** is one item of that kind. A **column** is one fact about every item. Here is a `students` table drawn as text.

```text
 id | name          | email             | department           | year
----+---------------+-------------------+----------------------+------
  1 | Abebe Kebede  | abebe@example.com | Computer Science     |    2
  2 | Selam Tesfaye | selam@example.com | Software Engineering |    1
  3 | Dawit Alemu   | dawit@example.com | Computer Science     |    3
```

- The table is named `students`.
- It has five columns: `id`, `name`, `email`, `department`, `year`.
- It has three rows. Each row is one student.
- The cell where row 2 meets column `year` holds the value `1`.

Rows have no fixed order. If you need one, ask for it in your query (lesson 3).

Names of tables and columns are called **identifiers**. Use lowercase letters, digits and underscores, such as `join_date`. Avoid spaces and capital letters, because they force you to use double quotes everywhere.

> Tip: Name tables in the plural (`students`) and columns in the singular (`name`). It reads well in queries.

### NULL means unknown

A cell can be empty. SQL calls the empty value **NULL**. NULL does not mean zero and it does not mean an empty text. It means "no value" or "unknown". A student who has not given an email has a NULL email.

```text
 id | name        | email | department       | year
----+-------------+-------+------------------+------
  6 | Marta Haile |       | Computer Science |    1
```

The `psql` program shows NULL as a blank cell by default. You will meet NULL again in almost every lesson, because it behaves in surprising ways.

## Data types

Every column has a **data type**. It tells the database what kind of value the column holds and rejects the wrong kind. These are the types you will use most in PostgreSQL.

- `integer` (or `int`): whole numbers from about minus 2 billion to plus 2 billion.
- `smallint`: small whole numbers, from minus 32768 to 32767. Good for a year of study.
- `bigint`: very large whole numbers.
- `numeric(8, 2)`: exact decimals. `8` is the total digits and `2` is the digits after the point. Use it for money.
- `real` and `double precision`: approximate decimals. Do not use them for money.
- `text`: text of any length. This is the best choice for names and titles in PostgreSQL.
- `varchar(100)`: text with a maximum length of 100.
- `boolean`: `true` or `false`.
- `date`: a day, written `'2026-01-15'`.
- `time`: a time of day, such as `'14:30'`.
- `timestamp`: a day and a time together.
- `timestamptz`: a timestamp with time zone. Prefer it for moments in time.

Text and dates are written inside single quotes: `'Abebe'`, `'2026-01-15'`. Numbers are not quoted.

> Note: SQLite has only a few storage types (INTEGER, REAL, TEXT, BLOB, NUMERIC) and is relaxed about them. MySQL uses `INT`, `VARCHAR(n)`, `DATETIME` and `TINYINT(1)` for booleans.

## Primary keys

Two students can have the same name. So how do you point to exactly one student? You give every row a unique number. This column is the **primary key**.

A primary key has three rules:

- It must be unique. No two rows share a value.
- It must not be NULL.
- It should never change.

In the `students` table the `id` column is the primary key. Student 3 is always Dawit, even if he changes his name or email. Other tables will use this number to refer to him. That is the "relation" in relational database.

A key made from real data, such as an email, is a **natural key**. A key made up only for the database, such as `id`, is a **surrogate key**. Most teams use surrogate keys because real data changes. Lesson 7 discusses this.

## SQL basics

A SQL command is called a **statement**. Statements end with a semicolon.

```sql
SELECT 1 + 1;
```

```text
 ?column?
----------
        2
(1 row)
```

Line by line: `SELECT` asks the database to calculate and return something. `1 + 1` is the expression. The semicolon ends the statement. The result is a table with one row and one column. The column has no name, so PostgreSQL calls it `?column?`.

A few rules:

- Keywords like `SELECT` are not case sensitive. `select` works too. Writing keywords in capitals is a common style.
- Text values use single quotes. Double quotes are for identifiers.
- A comment starts with two hyphens: `-- this is ignored`.
- Whitespace and new lines do not matter, so you can split a long statement across lines.

## Installing and starting

You need one DBMS on your computer. Pick one.

### PostgreSQL

- Windows or macOS: download the installer from postgresql.org, run it, and choose a password for the user `postgres`. Remember it. Keep the default port, 5432.
- Ubuntu: `sudo apt install postgresql`, then `sudo -u postgres psql`.

`psql` is the command line client that comes with PostgreSQL. Start it and connect:

```bash
psql -U postgres
```

```text
Password for user postgres:
psql (17.2)
Type "help" for help.

postgres=#
```

The prompt `postgres=#` tells you the database you are connected to. The version number on your machine will differ.

### SQLite, the no install option

SQLite stores a whole database in one file and needs no server. Install `sqlite3` (on Ubuntu: `sudo apt install sqlite3`) and run `sqlite3 campus.db`. It creates the file if it does not exist.

## psql basics

Commands that start with a backslash are `psql` commands, not SQL. They need no semicolon.

- `\l`: list all databases.
- `\c name`: connect to another database.
- `\dt`: list tables in the current database.
- `\d students`: show the columns of one table.
- `\?`: help for psql commands.
- `\q`: quit.

Create a database for this course and connect to it. `CREATE DATABASE` is SQL, so it needs a semicolon.

```sql
CREATE DATABASE campus_clubs;
```

```text
CREATE DATABASE
```

```text
postgres=# \c campus_clubs
You are now connected to database "campus_clubs" as user "postgres".
campus_clubs=#
```

The database is empty, so `\dt` prints `Did not find any relations.` In lesson 2 you will fill it.

In SQLite the same helper commands start with a dot: `.tables` lists tables, `.schema` shows definitions, `.headers on` and `.mode column` make results readable, and `.quit` leaves.

## Common mistakes

1. Forgetting the semicolon. The prompt changes to `postgres-#` and nothing runs. psql is waiting for more. Type `;` and press Enter.
2. Wrong quotes. `SELECT "Abebe";` gives `ERROR:  column "Abebe" does not exist`. Double quotes mean an identifier. Use single quotes: `SELECT 'Abebe';`.
3. Wrong password or server not running. You see `psql: error: connection to server at "localhost" (::1), port 5432 failed: FATAL:  password authentication failed for user "postgres"` or `Connection refused`. Check the password. For `Connection refused`, start the PostgreSQL service.
4. A typo in a keyword. `SELEC 1;` gives `ERROR:  syntax error at or near "SELEC"`. The message points to where PostgreSQL got lost. Look at that word and the one before it.

## Try it

Do this on your machine.

1. Start `psql` and run `SELECT 2 * 21;`. Expected result: one row with `42`.
2. Run `SELECT 'Hello, ' || 'Zemen Labs' AS greeting;`. The `||` joins text. Expected output:

```text
     greeting
------------------
 Hello, Zemen Labs
(1 row)
```

3. Run `CREATE DATABASE campus_clubs;`, then `\c campus_clubs`, then `\dt`. You should see `Did not find any relations.`
4. Break it on purpose: type `SELECT 2 * 21` without a semicolon and notice the prompt change. Then type `;`.

## Exercises

1. Write a query that shows today's date. Then one that shows `LENGTH('Addis Ababa')`.
2. Draw on paper a `clubs` table with three columns and three rows. Which column is the primary key and why?
3. For each value choose a data type: a student's year of study, a club fee in birr with cents, a club name, whether a student is active, an event date.

## Quick check

- What is a row and what is a column? Answer: A row is one item, such as one student. A column is one fact stored about every item, such as the email.
- What does NULL mean? Answer: No value or unknown. It is not zero and not an empty text.
- Which quotes do you use for text values? Answer: Single quotes, like `'Abebe'`. Double quotes are for identifiers.

## Recap

- A relational database stores data in tables made of rows and columns, and SQL is the language to use it.
- Every column has a data type, and values are checked against it. NULL means unknown.
- A primary key is a unique, never NULL, stable value that identifies one row.
- Statements end with a semicolon, text uses single quotes, and keywords are not case sensitive.
- In `psql`, backslash commands such as `\l`, `\c`, `\dt`, `\d` and `\q` help you move around.
