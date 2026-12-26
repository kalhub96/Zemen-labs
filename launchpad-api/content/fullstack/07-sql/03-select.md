---
title: Reading Data with SELECT
minutes: 40
---
`SELECT` is the most used statement in SQL. It reads data from tables and gives it back as a result table. In this lesson you will choose columns, rename them, filter rows with every common operator, sort, limit and remove duplicates.

We use the `students` and `clubs` tables from lesson 2. For reference, `students` looks like this.

```text
 id | name          | email             | department           | year
----+---------------+-------------------+----------------------+------
  1 | Abebe Kebede  | abebe@example.com | Computer Science     |    2
  2 | Selam Tesfaye | selam@example.com | Software Engineering |    1
  3 | Dawit Alemu   | dawit@example.com | Computer Science     |    3
  4 | Hana Girma    | hana@example.com  | Information Systems  |    2
  5 | Yonas Bekele  | yonas@example.com | Software Engineering |    2
  6 | Marta Haile   |                   | Computer Science     |    1
```

## Choosing columns

The basic form is `SELECT columns FROM table;`.

```sql
SELECT name, department FROM students;
```

```text
 name          | department
---------------+----------------------
 Abebe Kebede  | Computer Science
 Selam Tesfaye | Software Engineering
 Dawit Alemu   | Computer Science
 Hana Girma    | Information Systems
 Yonas Bekele  | Software Engineering
 Marta Haile   | Computer Science
(6 rows)
```

`FROM students` says where the data is. `name, department` says which columns, in the order you want them. A SELECT never changes the data. It only reads.

`SELECT *` means all columns. It is handy for a quick look, but in real programs list the columns you need. It is faster and it does not break when someone adds a column.

### Expressions

A column in the list can be a calculation.

```sql
SELECT name, year + 1 AS next_year, UPPER(name) AS shout
FROM students
LIMIT 2;
```

```text
 name          | next_year | shout
---------------+-----------+---------------
 Abebe Kebede  |         3 | ABEBE KEBEDE
 Selam Tesfaye |         2 | SELAM TESFAYE
(2 rows)
```

`year + 1` does arithmetic on every row. `UPPER` is a function that changes text to capitals. Other common ones: `LOWER`, `LENGTH`, `ROUND`, `ABS`. To join text use `||` in PostgreSQL and SQLite, and `CONCAT(a, b)` in MySQL.

### Aliases with AS

`AS` gives a column a new name in the result. It does not change the table. Use double quotes if the alias has spaces: `AS "next year"`. You can also give tables short names, which you will need for joins: `FROM students AS s`.

> Tip: `AS` is optional in PostgreSQL, but writing it makes the query easier to read.

## Filtering with WHERE

`WHERE` keeps only the rows for which a condition is true. It comes after `FROM`.

```sql
SELECT name, year FROM students WHERE department = 'Computer Science';
```

```text
 name         | year
--------------+------
 Abebe Kebede |    2
 Dawit Alemu  |    3
 Marta Haile  |    1
(3 rows)
```

Text in a comparison needs single quotes and must match exactly, including capitals.

### Comparison operators

- `=` equal. One equals sign, not two.
- `<>` or `!=` not equal.
- `<`, `>`, `<=`, `>=` less, greater, and the versions that include equal.

```sql
SELECT name FROM students WHERE year >= 2;
```

```text
 name
--------------
 Abebe Kebede
 Dawit Alemu
 Hana Girma
 Yonas Bekele
(4 rows)
```

### AND, OR and NOT

`AND` needs both conditions to be true. `OR` needs at least one. `NOT` flips a condition.

```sql
SELECT name FROM students
WHERE department = 'Computer Science' AND year >= 2;
```

```text
 name
--------------
 Abebe Kebede
 Dawit Alemu
(2 rows)
```

```sql
SELECT name FROM students
WHERE department = 'Information Systems' OR year = 1;
```

```text
 name
---------------
 Selam Tesfaye
 Hana Girma
 Marta Haile
(3 rows)
```

```sql
SELECT name FROM students WHERE NOT department = 'Computer Science';
```

```text
 name
---------------
 Selam Tesfaye
 Hana Girma
 Yonas Bekele
(3 rows)
```

`AND` is stronger than `OR`, like multiplication is stronger than addition. Use parentheses to be clear.

```sql
SELECT name FROM students
WHERE department = 'Software Engineering'
   OR department = 'Information Systems' AND year = 2;
```

```text
 name
---------------
 Selam Tesfaye
 Hana Girma
 Yonas Bekele
(3 rows)
```

SQL read this as: Software Engineering, or (Information Systems and year 2). Selam is year 1, and he is in the result. With parentheses around the two departments:

```sql
SELECT name FROM students
WHERE (department = 'Software Engineering'
   OR department = 'Information Systems') AND year = 2;
```

```text
 name
--------------
 Hana Girma
 Yonas Bekele
(2 rows)
```

> Warning: Mixing AND and OR without parentheses is a very common source of wrong results.

### IN and BETWEEN

`IN` checks a value against a list. It replaces many ORs.

```sql
SELECT name FROM students
WHERE department IN ('Software Engineering', 'Information Systems');
```

```text
 name
---------------
 Selam Tesfaye
 Hana Girma
 Yonas Bekele
(3 rows)
```

`NOT IN` is the opposite. `BETWEEN a AND b` includes both ends: `year BETWEEN 2 AND 3` is the same as `year >= 2 AND year <= 3`.

### LIKE for patterns

`LIKE` matches text against a pattern. Two symbols are special: `%` means any number of characters, even none, and `_` means exactly one character.

```sql
SELECT name FROM students WHERE name LIKE 'H_na%';
```

```text
 name
------------
 Hana Girma
(1 row)
```

- `'A%'` starts with A.
- `'%Haile'` ends with Haile.
- `'%am%'` contains `am` anywhere.

In PostgreSQL `LIKE` is case sensitive. `ILIKE` ignores case: `name ILIKE 'abebe%'` finds Abebe Kebede. In SQLite and MySQL `LIKE` already ignores case for plain English letters.

### IS NULL

Marta has no email. To find her you must use `IS NULL`.

```sql
SELECT name FROM students WHERE email IS NULL;
```

```text
 name
-------------
 Marta Haile
(1 row)
```

`IS NOT NULL` finds rows that have a value. Never write `email = NULL`. NULL is unknown, and "unknown equals unknown" is not true, so that condition matches no rows at all, and gives no error either.

## Sorting and paging

### ORDER BY

Without `ORDER BY`, the order of rows is not promised. Add it at the end. `ASC` is ascending and the default. `DESC` is descending. You can sort by many columns: the second is used when the first is equal.

```sql
SELECT name, year FROM students ORDER BY year DESC, name ASC;
```

```text
 name          | year
---------------+------
 Dawit Alemu   |    3
 Abebe Kebede  |    2
 Hana Girma    |    2
 Yonas Bekele  |    2
 Marta Haile   |    1
 Selam Tesfaye |    1
(6 rows)
```

In PostgreSQL, NULLs sort last in ascending order. You can write `NULLS FIRST` or `NULLS LAST` to choose.

### LIMIT and OFFSET

`LIMIT n` returns at most n rows. `OFFSET k` skips the first k rows. Together they make pages.

```sql
SELECT name FROM students ORDER BY year DESC, name LIMIT 3 OFFSET 3;
```

```text
 name
---------------
 Yonas Bekele
 Marta Haile
 Selam Tesfaye
(3 rows)
```

The sorted list is Dawit, Abebe, Hana, Yonas, Marta, Selam. Skipping 3 starts at Yonas, and 3 rows are shown. Page number p with size 3 uses `OFFSET (p - 1) * 3`. Always add `ORDER BY` with paging, or pages may overlap. MySQL and SQLite support the same `LIMIT ... OFFSET`. SQL Server does not.

## DISTINCT

`DISTINCT` removes duplicate rows from the result.

```sql
SELECT DISTINCT year FROM students ORDER BY year;
```

```text
 year
------
    1
    2
    3
(3 rows)
```

Without it, you would get 6 rows with 2 and 1 repeated. With several columns, a row is a duplicate only if all the columns match.

## Common mistakes

1. Double quotes for text: `WHERE department = "Computer Science"` gives `ERROR:  column "Computer Science" does not exist`. Use single quotes.
2. `= NULL`: no error, no rows. Use `IS NULL`.
3. A wrong column name: `SELECT nam FROM students;` gives `ERROR:  column "nam" does not exist` and `LINE 1: SELECT nam FROM students;`. Check spelling with `\d students`.
4. Using an alias in WHERE: `SELECT year + 1 AS next FROM students WHERE next > 2;` gives `ERROR:  column "next" does not exist`. WHERE runs before aliases exist. Repeat the expression: `WHERE year + 1 > 2`.
5. Wrong capitals in text: `'computer science'` matches nothing. Use the same capitals as the data, or `ILIKE`.

## Try it

Write queries for each task and check the result against the table above.

1. Show the name and email of students in year 1.
2. Show the names of students whose name contains `an`. Expected: only Hana Girma.
3. Show students ordered by year from highest to lowest, with `name` as the second sort key so the result is always the same. Expected first row: Dawit Alemu.
4. Show the clubs sorted by `fee` from highest to lowest. Expected result:

```text
 name             |  fee
------------------+--------
 Robotics Club    | 100.00
 Photography Club |  75.00
 Coding Club      |  50.00
 Debate Club      |   0.00
(4 rows)
```

## Exercises

1. List every club that was founded after 2016, with its name and founded year.
2. List students who are in Computer Science or Software Engineering and are in year 2 or higher, using parentheses.
3. List the distinct departments in alphabetical order, then the names of students whose email ends with `@example.com`.

## Quick check

- Which clause filters rows and which sorts them? Answer: `WHERE` filters and `ORDER BY` sorts.
- How do you find rows with a missing value? Answer: Use `IS NULL`. The test `= NULL` never matches.
- What do `%` and `_` mean in LIKE? Answer: `%` matches any number of characters and `_` matches exactly one.

## Recap

- `SELECT columns FROM table` reads data, and `*` means all columns.
- `AS` renames a column in the result, and expressions can calculate new values.
- `WHERE` uses comparison operators, AND, OR, NOT, IN, BETWEEN, LIKE and IS NULL. Use parentheses with AND and OR.
- `ORDER BY` sorts, and `LIMIT` with `OFFSET` pages the result.
- `DISTINCT` removes duplicate rows.
