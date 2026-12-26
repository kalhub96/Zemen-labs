---
title: Relationships and Joins
minutes: 45
---
Real data lives in many tables that point at each other: a club has events, and students belong to clubs. In this lesson you will link tables with foreign keys, model one to many and many to many relationships, and combine tables with `INNER`, `LEFT`, `RIGHT` and `FULL` joins. You will also join a table to itself and join three tables in one query. All SQL is PostgreSQL style.

## Foreign keys and one to many

A **foreign key** is a column whose values must match the primary key of another table. It is the link between two tables. A club can hold many events, but each event belongs to one club. This is a **one to many** relationship. The "many" table (events) gets the foreign key.

```sql
CREATE TABLE events (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  club_id     integer REFERENCES clubs(id),
  title       text NOT NULL,
  event_date  date NOT NULL,
  location    text
);
```

```text
CREATE TABLE
```

`club_id integer REFERENCES clubs(id)` says: every value in `club_id` must exist in `clubs.id`, or be NULL. Now add five events. The last one is a campus wide Welcome Day that belongs to no club, so its `club_id` is NULL.

```sql
INSERT INTO events (club_id, title, event_date, location) VALUES
  (1, 'Git Workshop',   '2026-03-05', 'Lab 3'),
  (1, 'Hack Night',     '2026-04-12', 'Lab 1'),
  (2, 'Robot Demo Day', '2026-03-20', 'Main Hall'),
  (3, 'Open Debate',    '2026-03-28', 'Room 204'),
  (NULL, 'Welcome Day', '2026-02-15', 'Main Hall');
```

```text
INSERT 0 5
```

The database now protects you. Try an event for a club that does not exist.

```sql
INSERT INTO events (club_id, title, event_date) VALUES (99, 'Ghost Event', '2026-05-01');
```

```text
ERROR:  insert or update on table "events" violates foreign key constraint "events_club_id_fkey"
DETAIL:  Key (club_id)=(99) is not present in table "clubs".
```

The same rule stops you deleting a club that still has events. The error says `update or delete on table "clubs" violates foreign key constraint "events_club_id_fkey" on table "events"`.

You can choose another behaviour when you create the key:

- `ON DELETE RESTRICT` or the default `NO ACTION`: refuse the delete, as above.
- `ON DELETE CASCADE`: delete the child rows too. Deleting a club also deletes its events.
- `ON DELETE SET NULL`: keep the child rows and set their `club_id` to NULL.

## Many to many with a join table

A student can join many clubs, and a club has many students. This is **many to many**. A single column cannot hold it. The standard solution is a third table, called a **join table** (also a link table or junction table), with one row for each pair.

```sql
CREATE TABLE memberships (
  student_id  integer NOT NULL REFERENCES students(id),
  club_id     integer NOT NULL REFERENCES clubs(id),
  joined_on   date NOT NULL DEFAULT CURRENT_DATE,
  role        text NOT NULL DEFAULT 'member',
  PRIMARY KEY (student_id, club_id)
);
```

```text
CREATE TABLE
```

The table constraint `PRIMARY KEY (student_id, club_id)` is a **composite key**: the pair must be unique. A student cannot join the same club twice. Extra facts about the pair, such as `joined_on` and `role`, live here too.

```sql
INSERT INTO memberships (student_id, club_id, joined_on, role) VALUES
  (1, 1, '2025-09-10', 'leader'),
  (1, 2, '2025-10-02', 'member'),
  (2, 1, '2025-09-15', 'member'),
  (3, 1, '2025-09-12', 'member'),
  (3, 3, '2025-09-20', 'leader'),
  (4, 3, '2025-10-05', 'member'),
  (5, 2, '2025-10-01', 'leader');
```

```text
INSERT 0 7
```

Marta (id 6) has joined no club, and the Photography Club (id 4) has no members. This matters for joins.

## INNER JOIN

A **join** puts columns from two tables side by side in one result. The `ON` condition says which rows belong together. First, events with their club name.

```sql
SELECT c.name AS club, e.title, e.event_date
FROM events AS e
INNER JOIN clubs AS c ON c.id = e.club_id
ORDER BY e.event_date;
```

```text
     club      |     title      | event_date
---------------+----------------+------------
 Coding Club   | Git Workshop   | 2026-03-05
 Robotics Club | Robot Demo Day | 2026-03-20
 Debate Club   | Open Debate    | 2026-03-28
 Coding Club   | Hack Night     | 2026-04-12
(4 rows)
```

Line by line: `FROM events AS e` starts with events and names it `e`. `INNER JOIN clubs AS c` adds clubs as `c`. `ON c.id = e.club_id` matches each event to the club whose id equals its `club_id`. `INNER` is optional: `JOIN` alone means inner join.

An inner join keeps only rows that have a match on both sides. Welcome Day has no club and the Photography Club has no events, so neither appears. There are 5 events but only 4 rows.

## LEFT, RIGHT and FULL joins

An **outer join** keeps rows that have no match. The missing side is filled with NULL.

### LEFT JOIN

`LEFT JOIN` keeps every row of the left table (the one in `FROM`), matched or not.

```sql
SELECT c.name AS club, e.title
FROM clubs AS c
LEFT JOIN events AS e ON e.club_id = c.id
ORDER BY c.id, e.id;
```

```text
       club       |     title
------------------+----------------
 Coding Club      | Git Workshop
 Coding Club      | Hack Night
 Robotics Club    | Robot Demo Day
 Debate Club      | Open Debate
 Photography Club |
(5 rows)
```

The Photography Club is kept, with an empty (NULL) title.

To find rows that have no match, filter on a NULL from the right side. This is called an **anti join**.

```sql
SELECT c.name AS club
FROM clubs AS c
LEFT JOIN events AS e ON e.club_id = c.id
WHERE e.id IS NULL;
```

```text
       club
------------------
 Photography Club
(1 row)
```

### Counting with a LEFT JOIN

Use `COUNT(m.student_id)`, a column of the right table, so unmatched clubs get 0. `COUNT(*)` would give 1 for the Photography Club, because the unmatched row still exists.

```sql
SELECT c.name AS club, COUNT(m.student_id) AS members
FROM clubs AS c
LEFT JOIN memberships AS m ON m.club_id = c.id
GROUP BY c.id, c.name
ORDER BY members DESC, c.name;
```

```text
       club       | members
------------------+---------
 Coding Club      |       3
 Debate Club      |       2
 Robotics Club    |       2
 Photography Club |       0
(4 rows)
```

### RIGHT JOIN and FULL JOIN

`RIGHT JOIN` is the mirror image: it keeps every row of the right table. Most people swap the tables and use `LEFT JOIN`.

The query `FROM clubs AS c RIGHT JOIN events AS e ON e.club_id = c.id` returns all 5 events, and Welcome Day gets an empty club.

`FULL JOIN` keeps unmatched rows from both sides.

```sql
SELECT c.name AS club, e.title
FROM clubs AS c
FULL JOIN events AS e ON e.club_id = c.id
ORDER BY c.id, e.id;
```

```text
       club       |     title
------------------+----------------
 Coding Club      | Git Workshop
 Coding Club      | Hack Night
 Robotics Club    | Robot Demo Day
 Debate Club      | Open Debate
 Photography Club |
                  | Welcome Day
(6 rows)
```

## Self joins and joining three tables

### Self join

Sometimes a table points at itself. Suppose a student can be referred by another student. Add a column that holds the referrer's id.

```sql
ALTER TABLE students ADD COLUMN referred_by integer REFERENCES students(id);
UPDATE students SET referred_by = 1 WHERE id IN (2, 3);
UPDATE students SET referred_by = 3 WHERE id = 4;
```

```text
ALTER TABLE
UPDATE 2
UPDATE 1
```

To show names, use the table twice with two different aliases.

```sql
SELECT s.name AS student, r.name AS referred_by
FROM students AS s
LEFT JOIN students AS r ON r.id = s.referred_by
ORDER BY s.id;
```

```text
    student    | referred_by
---------------+--------------
 Abebe Kebede  |
 Selam Tesfaye | Abebe Kebede
 Dawit Alemu   | Abebe Kebede
 Hana Girma    | Dawit Alemu
 Yonas Bekele  |
 Marta Haile   |
(6 rows)
```

`s` is the student and `r` is the same table playing the referrer. The two aliases are required.

### Three tables

To answer "which student is in which club" you must cross the join table. Join in a chain: students to memberships to clubs.

```sql
SELECT s.name, c.name AS club
FROM memberships AS m
INNER JOIN students AS s ON s.id = m.student_id
INNER JOIN clubs AS c ON c.id = m.club_id
ORDER BY s.name, c.name;
```

```text
     name      |     club
---------------+---------------
 Abebe Kebede  | Coding Club
 Abebe Kebede  | Robotics Club
 Dawit Alemu   | Coding Club
 Dawit Alemu   | Debate Club
 Hana Girma    | Debate Club
 Selam Tesfaye | Coding Club
 Yonas Bekele  | Robotics Club
(7 rows)
```

Each extra table is one more `JOIN ... ON ...`. ## Common mistakes

1. An ambiguous column: `SELECT id FROM clubs c JOIN events e ON e.club_id = c.id;` gives `ERROR:  column reference "id" is ambiguous`. Write `c.id` or `e.id`.
2. A wrong ON condition, such as `ON c.id = e.id`: no error, but wrong rows. Always join the foreign key to the key it points at.
3. A WHERE on the right table after a LEFT JOIN: `WHERE e.event_date > '2026-03-01'` removes the NULL rows, so the join acts like an inner join. Put such a test in the `ON` clause instead.

## Try it

1. Show each event with its club name, but keep Welcome Day with an empty club (a left join from events).
2. List the leaders: student name, club name and role, where `role = 'leader'`. Expected: Abebe (Coding Club), Dawit (Debate Club), Yonas (Robotics Club).

## Exercises

1. Show every club with the number of events it holds, including clubs with zero events.
2. List the names of students who are in the Robotics Club, using three tables.
3. List students with the clubs they joined, but include students with no club, so Marta appears with an empty club.

## Quick check

- Which table gets the foreign key in a one to many relationship? Answer: The "many" side, for example `events.club_id`.
- Why does a many to many relationship need a third table? Answer: One column cannot hold many values, so a join table stores one row per pair.
- How do you find rows with no match in another table? Answer: Use `LEFT JOIN` and filter with `WHERE right_table.key IS NULL`.

## Recap

- A foreign key links a column to another table's key, and PostgreSQL refuses values that do not exist there.
- One to many uses a foreign key on the many side. Many to many uses a join table with a composite primary key.
- `INNER JOIN` keeps matches only. `LEFT`, `RIGHT` and `FULL` also keep unmatched rows and fill the gaps with NULL.
- A self join uses one table twice with two aliases. Chain several `JOIN ... ON` lines to reach three or more tables.
- Qualify column names with aliases.
