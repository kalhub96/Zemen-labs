---
title: UPDATE, DELETE and Aggregates
minutes: 40
---
Data changes: students move up a year, clubs change their fee, and mistakes must be removed. In this lesson you will change rows with `UPDATE`, remove rows with `DELETE`, and then summarise many rows into one answer with `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY` and `HAVING`. You will also learn the order in which SQL really runs a query.

## UPDATE

`UPDATE` changes values in existing rows. The form is `UPDATE table SET column = value WHERE condition;`.

To practise safely, first add a test student. The `RETURNING` clause shows the new row.

```sql
INSERT INTO students (name, email, department, year)
VALUES ('Test Student', 'test@example.com', 'Computer Science', 1)
RETURNING id;
```

```text
 id
----
  7
(1 row)
```

Now change that student. Several columns are set at once, separated by commas.

```sql
UPDATE students
SET email = 'tester@example.com', year = 2
WHERE id = 7;
```

```text
UPDATE 1
```

`UPDATE 1` tells you how many rows changed. Always read that number. If you expected 1 and see 0, your WHERE matched nothing. If you expected 1 and see 6, something is wrong.

### Calculated updates

The new value may use the old value.

```sql
UPDATE clubs SET fee = fee + 10 WHERE name = 'Robotics Club';
SELECT name, fee FROM clubs WHERE name = 'Robotics Club';
```

```text
UPDATE 1
     name      |  fee
---------------+--------
 Robotics Club | 110.00
(1 row)
```

Put it back so the later examples match: `UPDATE clubs SET fee = 100 WHERE name = 'Robotics Club';`.

### The danger of a missing WHERE

Read this one, but do not run it.

```sql
UPDATE clubs SET fee = 0;
```

```text
UPDATE 4
```

Without `WHERE`, every row changes. All four clubs are now free. There is no undo button in a normal session. Lesson 8 shows how transactions let you roll back. For now, a good habit: write the `WHERE` first, or test it with a `SELECT` using the same condition before you run the `UPDATE`.

> Warning: If you ran it by mistake, restore the fees: Coding 50, Robotics 100, Photography 75. The Debate Club stays 0.

## DELETE

`DELETE FROM table WHERE condition;` removes rows.

```sql
DELETE FROM students WHERE id = 7;
```

```text
DELETE 1
```

The test student is gone. As with `UPDATE`, leaving out `WHERE` deletes every row: `DELETE FROM students;` empties the table. The table itself stays. `TRUNCATE` is a faster way to empty a table.

> Tip: The id 7 is not used again. Identity counters never go back, and a gap in the ids is normal.

## Aggregate functions

An **aggregate function** reads many rows and returns one value.

- `COUNT(*)`: the number of rows.
- `COUNT(column)`: the number of rows where that column is not NULL.
- `SUM(column)`: the total.
- `AVG(column)`: the average.
- `MIN(column)` and `MAX(column)`: the smallest and largest value.

```sql
SELECT COUNT(*) AS total,
       COUNT(email) AS with_email,
       COUNT(DISTINCT department) AS departments
FROM students;
```

```text
 total | with_email | departments
-------+------------+-------------
     6 |          5 |           3
(1 row)
```

`COUNT(*)` counts all 6 rows. `COUNT(email)` skips Marta, whose email is NULL. `COUNT(DISTINCT department)` counts different departments only. All aggregates except `COUNT(*)` ignore NULL.

```sql
SELECT SUM(fee) AS total_fees,
       ROUND(AVG(fee), 2) AS average_fee,
       MIN(fee) AS cheapest,
       MAX(fee) AS dearest
FROM clubs;
```

```text
 total_fees | average_fee | cheapest | dearest
------------+-------------+----------+---------
     225.00 |       56.25 |     0.00 |  100.00
(1 row)
```

`ROUND(x, 2)` keeps two decimals. On an empty table `COUNT` returns 0, while `SUM`, `AVG`, `MIN` and `MAX` return NULL.

You can add `WHERE` before aggregating. The next query averages only the students of year 2 or higher: `SELECT COUNT(*) FROM students WHERE year >= 2;` returns 4.

## GROUP BY

An aggregate alone gives one row for the whole table. `GROUP BY` splits the rows into groups and gives one result per group.

```sql
SELECT department, COUNT(*) AS students, ROUND(AVG(year), 2) AS avg_year
FROM students
GROUP BY department
ORDER BY department;
```

```text
 department           | students | avg_year
----------------------+----------+----------
 Computer Science     |        3 |     2.00
 Information Systems  |        1 |     2.00
 Software Engineering |        2 |     1.50
(3 rows)
```

Think of it as three steps. Put the rows in a pile for each department. Run `COUNT` and `AVG` on each pile. Write one row per pile.

You may group by more than one column. Each different combination becomes a group: `GROUP BY department, year`.

### The golden rule

Every column in the SELECT list must be either inside an aggregate function or listed in `GROUP BY`. Otherwise PostgreSQL does not know which row's value to show.

```sql
SELECT name, department, COUNT(*) FROM students GROUP BY department;
```

```text
ERROR:  column "students.name" must appear in the GROUP BY clause or be used in an aggregate function
LINE 1: SELECT name, department, COUNT(*) FROM students GROUP BY dep...
```

Three students are in Computer Science, so which name should it show? Remove `name`, or add it to `GROUP BY`.

> Note: MySQL used to allow such queries and return a random row. Do not rely on that. Standard SQL and PostgreSQL reject them.

## HAVING

`WHERE` filters rows before grouping. `HAVING` filters groups after they are made, so it can use aggregates.

```sql
SELECT department, COUNT(*) AS students
FROM students
GROUP BY department
HAVING COUNT(*) >= 2
ORDER BY students DESC;
```

```text
 department           | students
----------------------+----------
 Computer Science     |        3
 Software Engineering |        2
(2 rows)
```

You can use both together. This counts only students of year 2 or more, then keeps groups with at least 2:

```sql
SELECT department, COUNT(*) AS students
FROM students
WHERE year >= 2
GROUP BY department
HAVING COUNT(*) >= 2;
```

```text
 department       | students
------------------+----------
 Computer Science |        2
(1 row)
```

A shortcut to remember: `WHERE` is about rows, `HAVING` is about groups.

## The order SQL runs

You write `SELECT` first, but the database does not run it first. The logical order is:

1. `FROM`: find the table.
2. `WHERE`: keep matching rows.
3. `GROUP BY`: make groups.
4. `HAVING`: keep matching groups.
5. `SELECT`: calculate the columns and aliases.
6. `DISTINCT`: remove duplicates.
7. `ORDER BY`: sort.
8. `LIMIT` and `OFFSET`: cut the result.

This explains two rules you met before. An alias made in `SELECT` cannot be used in `WHERE`, because `WHERE` runs earlier. But `ORDER BY` runs later, so it can use the alias, as you saw with `ORDER BY students DESC`.

## Common mistakes

1. An aggregate in WHERE: `WHERE COUNT(*) > 1` gives `ERROR:  aggregate functions are not allowed in WHERE`. Move the test to `HAVING`.
2. A forgotten GROUP BY column: see the `must appear in the GROUP BY clause` error above.
3. An `UPDATE` or `DELETE` with no `WHERE`: it works, silently, on every row. Check the row count in the reply.
4. Using `COUNT(column)` when you mean `COUNT(*)`: rows with NULL in that column are skipped, so the number is too small.

## Try it

1. Insert a student `('Test Student', 'test@example.com', 'Computer Science', 1)`. Update the department to `Information Systems` for that id, and check the reply says `UPDATE 1`.
2. Run `SELECT department, COUNT(*) FROM students GROUP BY department;`. Information Systems should now have 2.
3. Delete the test student by id and run the query again. The counts return to 3, 1 and 2.
4. Count how many students are in each year: `SELECT year, COUNT(*) FROM students GROUP BY year ORDER BY year;`. Expected: year 1 has 2, year 2 has 3, year 3 has 1.

## Exercises

1. Change the email of Marta Haile to `marta@example.com`, then use `COUNT(email)` to see the new number. Set it back to NULL with `SET email = NULL`.
2. Find the average `founded_year` of the clubs, rounded to whole years, and the oldest club year.
3. For each department show the highest year of study, but only for departments with more than one student.

## Quick check

- What is the difference between `COUNT(*)` and `COUNT(email)`? Answer: `COUNT(*)` counts all rows. `COUNT(email)` counts only rows where email is not NULL.
- When do you use HAVING instead of WHERE? Answer: When the condition uses an aggregate or must filter groups after `GROUP BY`.
- Why can ORDER BY use an alias but WHERE cannot? Answer: `SELECT` runs after `WHERE` but before `ORDER BY`, so the alias exists only for the later step.

## Recap

- `UPDATE ... SET ... WHERE` changes rows and `DELETE FROM ... WHERE` removes them. Without `WHERE` they touch every row.
- Read the reply such as `UPDATE 1`. It shows how many rows changed.
- Aggregates `COUNT`, `SUM`, `AVG`, `MIN` and `MAX` turn many rows into one value, and they ignore NULL (except `COUNT(*)`).
- `GROUP BY` makes one result row per group, and `HAVING` filters groups.
- SQL runs FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT in that order.
