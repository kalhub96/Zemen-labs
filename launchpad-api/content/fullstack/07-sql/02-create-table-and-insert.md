---
title: CREATE TABLE and INSERT
minutes: 35
---
Before you can ask questions, you need tables and data. In this lesson you will define tables with `CREATE TABLE`, protect them with constraints, add rows with `INSERT`, and change or remove tables with `ALTER` and `DROP`. At the end your campus club database will have real students and clubs.

Connect to your database first: `psql -U postgres -d campus_clubs`.

## CREATE TABLE

`CREATE TABLE` defines the name of a table, its columns, and the type of each column. This is the shape:

```sql
CREATE TABLE table_name (
  column1 type constraints,
  column2 type constraints,
  ...
);
```

Here is a first, simple version of the clubs table.

```sql
CREATE TABLE clubs (
  id            integer PRIMARY KEY,
  name          text,
  founded_year  smallint,
  fee           numeric(8, 2)
);
```

```text
CREATE TABLE
```

Line by line: the table is called `clubs`. Columns are listed inside parentheses and separated by commas. Each has a name, then a type. The last column has no comma after it. `PRIMARY KEY` marks `id` as the unique identifier.

This table works, but it allows nonsense: a club with no name, or a fee of minus 500. Constraints fix that. Drop this draft and start again with rules.

```sql
DROP TABLE clubs;
```

## Constraints

A **constraint** is a rule that the database checks on every insert and update. If a row breaks the rule, the database refuses it and your data stays clean.

### NOT NULL

The column must always have a value.

```sql
name text NOT NULL
```

### UNIQUE

No two rows may have the same value in this column. A NULL does not count as a duplicate, so several rows may have a NULL.

```sql
email text UNIQUE
```

### DEFAULT

If the insert gives no value, the database uses the default.

```sql
department text NOT NULL DEFAULT 'Undeclared'
```

### CHECK

A condition that must be true for every row.

```sql
year smallint CHECK (year BETWEEN 1 AND 6)
```

A check on a NULL value passes, because the result is unknown and not false. Add `NOT NULL` if you also forbid NULL.

### Identity columns

You should not invent ids by hand. Let the database count for you.

```sql
id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY
```

The first row gets 1, the next gets 2, and so on. Numbers are never reused, even after a delete, so gaps are normal.

> Note: Older PostgreSQL code writes `id serial PRIMARY KEY`. It does the same job. SQLite uses `INTEGER PRIMARY KEY AUTOINCREMENT`. MySQL uses `INT AUTO_INCREMENT PRIMARY KEY`.

## The real tables

Now create the two tables you will use for the next lessons.

```sql
CREATE TABLE students (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  email       text UNIQUE,
  department  text NOT NULL DEFAULT 'Undeclared',
  year        smallint CHECK (year BETWEEN 1 AND 6)
);

CREATE TABLE clubs (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  founded_year  smallint CHECK (founded_year >= 1990),
  fee           numeric(8, 2) NOT NULL DEFAULT 0 CHECK (fee >= 0)
);
```

```text
CREATE TABLE
CREATE TABLE
```

A rule over several columns can go at the end of the list as a **table constraint**, such as `PRIMARY KEY (student_id, club_id)`. You will use one in lesson 5.

PostgreSQL names the constraints itself, such as `students_email_key` and `students_year_check`. You will see these names in error messages.

## INSERT

`INSERT` adds rows. Always list the columns you are filling. The values come in the same order.

```sql
INSERT INTO students (name, email, department, year)
VALUES ('Abebe Kebede', 'abebe@example.com', 'Computer Science', 2);
```

```text
INSERT 0 1
```

`INSERT 0 1` means one row was inserted (the first number is an old internal detail that is always 0). The `id` was filled by the identity column, so we left it out.

### Many rows at once

Separate the rows with commas. This is faster than many single inserts.

```sql
INSERT INTO students (name, email, department, year) VALUES
  ('Selam Tesfaye', 'selam@example.com', 'Software Engineering', 1),
  ('Dawit Alemu',   'dawit@example.com', 'Computer Science',     3),
  ('Hana Girma',    'hana@example.com',  'Information Systems',  2),
  ('Yonas Bekele',  'yonas@example.com', 'Software Engineering', 2);
```

```text
INSERT 0 4
```

### Leaving columns out

A column you leave out gets its default, or NULL if there is no default. Marta has no email yet:

```sql
INSERT INTO students (name, department, year)
VALUES ('Marta Haile', 'Computer Science', 1);
```

Now the clubs. The Debate Club is free, so we write the word `DEFAULT` in place of its fee and the default 0 is used.

```sql
INSERT INTO clubs (name, founded_year, fee) VALUES
  ('Coding Club',      2018, 50),
  ('Robotics Club',    2020, 100),
  ('Debate Club',      2015, DEFAULT),
  ('Photography Club', 2021, 75);
```

```text
INSERT 0 4
```

The ids are 1 to 4 in this order. The next lessons rely on them, so keep the order.

> Warning: Strings with an apostrophe need it doubled: `'Women''s Club'`. A single `'` ends the text early.

### RETURNING

PostgreSQL can show you what it inserted, including generated values.

```sql
INSERT INTO clubs (name, founded_year) VALUES ('Chess Club', 2022)
RETURNING id, name;
```

```text
 id |    name
----+------------
  5 | Chess Club
(1 row)
```

`RETURNING` works in PostgreSQL and SQLite 3.35 and later. MySQL does not have it.

Delete the extra club so your data matches the examples: `DELETE FROM clubs WHERE name = 'Chess Club';`.

## ALTER TABLE and DROP TABLE

Plans change. `ALTER TABLE` changes a table after it exists. Try it on a scratch table so your real data stays safe.

```sql
CREATE TABLE trial_students (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL
);

INSERT INTO trial_students (name) VALUES ('Test One');

ALTER TABLE trial_students ADD COLUMN phone text;
ALTER TABLE trial_students RENAME COLUMN phone TO mobile;
ALTER TABLE trial_students ALTER COLUMN name TYPE varchar(80);
ALTER TABLE trial_students ADD CONSTRAINT mobile_unique UNIQUE (mobile);
ALTER TABLE trial_students DROP COLUMN mobile;
ALTER TABLE trial_students RENAME TO test_students;
```

Each statement prints `ALTER TABLE`. What they do:

- `ADD COLUMN` adds a column. Existing rows get NULL there.
- `RENAME COLUMN a TO b` renames a column.
- `ALTER COLUMN ... TYPE` changes a type. `SET NOT NULL`, `DROP NOT NULL`, `SET DEFAULT` and `DROP DEFAULT` change the other rules.
- `ADD CONSTRAINT` and `DROP CONSTRAINT` manage constraints by name.
- `DROP COLUMN` deletes a column and all its data.
- `RENAME TO` renames the table.

### DROP TABLE

```sql
DROP TABLE test_students;
DROP TABLE IF EXISTS test_students;
```

```text
DROP TABLE
NOTICE:  table "test_students" does not exist, skipping
DROP TABLE
```

`IF EXISTS` stops the error when the table is already gone. The same idea works as `CREATE TABLE IF NOT EXISTS`. `TRUNCATE TABLE name;` removes all rows but keeps the table.

> Warning: `DROP TABLE` and `DROP COLUMN` cannot be undone. There is no recycle bin. Check the name twice.

## Common mistakes

1. Missing a required value: `INSERT INTO students (email) VALUES ('x@example.com');` gives `ERROR:  null value in column "name" of relation "students" violates not-null constraint`. Provide `name`.
2. Duplicate in a UNIQUE column: inserting `abebe@example.com` again gives `ERROR:  duplicate key value violates unique constraint "students_email_key"` and `DETAIL:  Key (email)=(abebe@example.com) already exists.` Use a different value.
3. Failing a CHECK: a student with year 9 gives `ERROR:  new row for relation "students" violates check constraint "students_year_check"`.
4. Setting the identity yourself: `INSERT INTO students (id, name) VALUES (50, 'X');` gives `ERROR:  cannot insert a non-DEFAULT value into column "id"`. Leave `id` out.
5. Creating a table twice gives `ERROR:  relation "students" already exists`. Use `IF NOT EXISTS` or drop it first.

## Try it

1. Create a table `events_draft` with an identity primary key, a `title` that is NOT NULL, and an `event_date` of type `date`.
2. Insert two rows. Then try to insert a row with no title and read the error. It must mention `not-null constraint`.
3. Add a column `location text DEFAULT 'Main Hall'` with `ALTER TABLE`. Insert a row without a location and check the value.
4. Drop the table with `DROP TABLE events_draft;`.

Finally confirm your real data. We have not learned SELECT yet, so take a first look:

```sql
SELECT * FROM students;
```

```text
 id | name          | email             | department           | year
----+---------------+-------------------+----------------------+------
  1 | Abebe Kebede  | abebe@example.com | Computer Science     |    2
  2 | Selam Tesfaye | selam@example.com | Software Engineering |    1
  3 | Dawit Alemu   | dawit@example.com | Computer Science     |    3
  4 | Hana Girma    | hana@example.com  | Information Systems  |    2
  5 | Yonas Bekele  | yonas@example.com | Software Engineering |    2
  6 | Marta Haile   |                   | Computer Science     |    1
(6 rows)
```

## Exercises

1. Create a table `venues` with an identity id, a `name` that is required and unique, and a `capacity` that must be greater than 0.
2. Insert three venues in one statement. Then try to insert a venue with capacity 0 and read the error.
3. On `venues`, add a column `has_projector boolean DEFAULT false`. Insert a venue and use `RETURNING` to see its values.

## Quick check

- What does a CHECK constraint do? Answer: It defines a condition every row must satisfy. A row that breaks it is rejected.
- Why leave `id` out of an INSERT on an identity column? Answer: The database generates the next number itself. Supplying one with GENERATED ALWAYS is an error.
- What is the difference between `DROP TABLE` and `TRUNCATE`? Answer: `DROP TABLE` deletes the table itself. `TRUNCATE` removes all rows but keeps the table.

## Recap

- `CREATE TABLE` lists columns with a type and optional constraints.
- Use NOT NULL, UNIQUE, DEFAULT and CHECK so the database enforces your rules.
- Identity columns create ids automatically, and `INSERT` can add many rows in one statement.
- `ALTER TABLE` changes a table and `DROP TABLE` removes it for good.
- Error messages name the constraint that failed, so read them closely.
