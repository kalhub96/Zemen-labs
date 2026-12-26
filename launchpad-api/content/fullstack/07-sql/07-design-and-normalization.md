---
title: Database Design and Normalization
minutes: 40
---
A good design makes queries simple and keeps your data correct. A bad design repeats the same fact in many places, and sooner or later the copies disagree. In this lesson you will find entities and relationships, learn the first three normal forms by fixing one bad table step by step, and learn when it is sensible to break the rules.

## Entities and ER thinking

An **entity** is a kind of thing you store facts about. It becomes a table. An **attribute** is a fact about it. It becomes a column. A **relationship** is a link between two entities. It becomes a foreign key or a join table. Drawing these on paper first is called **ER thinking** (ER means entity relationship).

A simple method:

1. Read the description and underline the nouns. They are candidate entities.
2. For each entity, list its attributes and choose a primary key.
3. For each pair of entities, ask two questions and decide the relationship.

Take this description: "Students belong to a department. Students join clubs. Clubs hold events." The entities are student, department, club and event. For each pair ask: "Can one A have many B?" and "Can one B have many A?"

- Department and student: one department has many students, but a student has one department. One to many.
- Student and club: both sides have many. Many to many, so it needs a join table.
- Club and event: one club holds many events, and an event belongs to one club. One to many.
- Student and student profile (a passport photo, a bio): one to one. Put the foreign key in either table and add `UNIQUE` to it.

```text
departments 1 ---- N students N ---- M clubs 1 ---- N events
                             \_ memberships _/
```

Read `1 ---- N` as "one to many". The foreign key always sits on the N side. For many to many (M), the join table sits between the two.

> Tip: Name tables in the plural (`students`), columns in `snake_case`, and foreign keys as `table_singular_id` (`club_id`). Consistent names save time.

## The bad table

A beginner often builds one big table, like a spreadsheet. Here is a signup sheet for the clubs.

```text
 signup_id | student_name  | student_email     | department           | dept_head  | clubs                      | club_fees
-----------+---------------+-------------------+----------------------+------------+----------------------------+----------
         1 | Abebe Kebede  | abebe@example.com | Computer Science     | Dr. Mulu   | Coding Club, Robotics Club | 50, 100
         2 | Selam Tesfaye | selam@example.com | Software Engineering | Dr. Tigist | Coding Club                | 50
         3 | Dawit Alemu   | dawit@example.com | Computer Science     | Dr. Mulu   | Coding Club, Debate Club   | 50, 0
```

It looks fine, but it has problems called **anomalies**:

- Update anomaly: if Computer Science gets a new head, you must change every Computer Science row. Miss one and the data disagrees.
- Insert anomaly: you cannot add a new club until a student signs up, because every row needs a student.
- Delete anomaly: if Selam is removed, you also lose the fact that Dr. Tigist heads Software Engineering.
- Searching is hard: `WHERE clubs = 'Robotics Club'` misses Abebe, because his cell holds two clubs in one text.

**Normalization** is the step by step process that removes these problems. Each step is a **normal form**.

## First normal form (1NF)

A table is in 1NF when every cell holds one single value (it is **atomic**), there are no repeating columns such as `club1, club2`, and each row can be identified by a key.

The `clubs` and `club_fees` cells hold lists, so we break the rule. The fix: one row for each student and club pair. The key becomes the pair (`student_email`, `club_name`).

```text
 student_email     | student_name  | department           | dept_head  | club_name     | club_fee
-------------------+---------------+----------------------+------------+---------------+---------
 abebe@example.com | Abebe Kebede  | Computer Science     | Dr. Mulu   | Coding Club   |       50
 abebe@example.com | Abebe Kebede  | Computer Science     | Dr. Mulu   | Robotics Club |      100
 selam@example.com | Selam Tesfaye | Software Engineering | Dr. Tigist | Coding Club   |       50
 dawit@example.com | Dawit Alemu   | Computer Science     | Dr. Mulu   | Coding Club   |       50
 dawit@example.com | Dawit Alemu   | Computer Science     | Dr. Mulu   | Debate Club   |        0
```

Now a query for Robotics members is easy. But the name and department of Abebe are repeated, and so is the fee of the Coding Club.

## Second normal form (2NF)

A table is in 2NF when it is in 1NF and every non key column depends on the whole key, not on a part of it. This only matters when the key has more than one column, as it does here.

Ask for each column: which part of the key decides it?

- `student_name`, `department`, `dept_head` depend only on `student_email`. That is a partial dependency.
- `club_fee` depends only on `club_name`. Another partial dependency.

The fix is to move each group of facts to its own table:

- `students(student_email, student_name, department, dept_head)`
- `clubs(club_name, club_fee)`
- `memberships(student_email, club_name)`, which keeps only the link

Each fact is now stored once: a fee is in one row of `clubs`.

## Third normal form (3NF)

A table is in 3NF when it is in 2NF and no non key column depends on another non key column. Such a chain is called a **transitive dependency**.

In `students`, `dept_head` depends on `department`, and `department` depends on the student. The head is a fact about the department, not about the student. Computer Science still repeats `Dr. Mulu` for every CS student. The fix is a `departments` table.

A short way to remember all three: every non key column depends on the key (1NF), the whole key (2NF), and nothing but the key (3NF).

## The final design in SQL

We also replace long text keys with short integer ids (a **surrogate key**), because emails can change. Make a scratch database so you do not disturb the club tables.

```bash
psql -U postgres -c "CREATE DATABASE design_demo;"
psql -U postgres -d design_demo
```

```sql
CREATE TABLE departments (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL UNIQUE,
  head  text NOT NULL
);

CREATE TABLE students (
  id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           text NOT NULL,
  email          text NOT NULL UNIQUE,
  department_id  integer NOT NULL REFERENCES departments(id)
);

CREATE TABLE clubs (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL UNIQUE,
  fee   numeric(8, 2) NOT NULL DEFAULT 0
);

CREATE TABLE memberships (
  student_id  integer REFERENCES students(id),
  club_id     integer REFERENCES clubs(id),
  PRIMARY KEY (student_id, club_id)
);
```

```text
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
```

Create `departments` first, because `students` points at it. A table must exist before a foreign key can reference it. Now every anomaly is gone: a new head is one `UPDATE` on one row, a club can exist with no members, and deleting a student leaves the department intact.

> Note: In lesson 2 our `students.department` is plain text, so "Computer Science" repeats. That is a small violation of 3NF that we accepted to keep the first lessons simple. A real project would use a `departments` table as above.

## When to denormalize

**Denormalization** means breaking a normal form on purpose, usually to make reads faster or simpler. Normalize first. Break the rules only when you have a measured reason. Common good reasons:

- A stored counter. Counting members each time a page opens is slow on big tables, so keep `member_count` in `clubs` and update it when a member joins or leaves.
- A snapshot. If the Robotics fee changes next year, old payments must still show what was paid. Copy the fee into the row: `fee_paid` in `memberships`. This is not duplication, it is history.

```sql
ALTER TABLE clubs ADD COLUMN member_count integer NOT NULL DEFAULT 0;

UPDATE clubs
SET member_count = (SELECT COUNT(*) FROM memberships WHERE club_id = clubs.id);
```

The price is extra work: every change to the source must also update the copy, or the numbers drift apart. If you can get the speed with an index (lesson 8) or a view, do that instead.

## Common mistakes

1. Storing lists in a cell, such as `'Coding Club, Robotics Club'`. It breaks 1NF. Use a join table.
2. A foreign key to a column that is not unique: `ERROR:  there is no unique constraint matching given keys for referenced table "departments"`. Reference a primary key or a `UNIQUE` column.
3. Creating tables in the wrong order: `ERROR:  relation "departments" does not exist`. Create the referenced table first.

## Try it

Design a small table set on paper, then write the SQL in `design_demo`: a library where students borrow books. Each book has a title and an author, and one student can borrow many books over time. Expected: tables `books`, `students` and a `loans` table with `student_id`, `book_id` and `borrowed_on`. Which relationship is it, and why does it need a join table? Try inserting a loan for a student id that does not exist and read the error.

## Exercises

1. Is a table `events(id, title, club_name, club_fee)` in 3NF? Explain, and split it.
2. A table `orders(order_id, item_id, item_name, quantity)` has the key (`order_id`, `item_id`). Which column breaks 2NF and where should it go?
3. Give two examples from a campus app where denormalizing is sensible, and say how you would keep the copy correct.

## Quick check

- What does 1NF require? Answer: Every cell holds one value, with no lists or repeating columns, and rows are identified by a key.
- What is a transitive dependency? Answer: A non key column that depends on another non key column, such as `dept_head` depending on `department`.
- Why would you store `fee_paid` in `memberships` when `clubs` has `fee`? Answer: The club fee can change later, and the copy keeps the amount that was actually paid.

## Recap

- Entities become tables, attributes become columns, and relationships become foreign keys or join tables.
- 1NF: one value per cell. 2NF: depend on the whole key. 3NF: depend on nothing but the key.
- Normalization removes update, insert and delete anomalies by storing each fact once.
- Use surrogate integer ids and foreign keys to connect the tables.
- Denormalize only with a measured reason, and plan how the copy stays correct.
