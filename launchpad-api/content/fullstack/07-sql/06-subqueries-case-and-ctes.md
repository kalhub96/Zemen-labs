---
title: Subqueries, CASE, Views and CTEs
minutes: 45
---
As questions get harder, one simple query is not enough. In this lesson you will put a query inside another query (a subquery), choose values with `CASE`, save a query as a view, combine results with `UNION`, name steps with `WITH`, and meet window functions. The data is the same campus club database from lesson 5. All SQL is PostgreSQL style.

## Subqueries

A **subquery** is a `SELECT` inside parentheses, used inside another query. The inner query runs first and the outer query uses its answer.

### A single value

Which clubs charge more than the average fee? First the average:

```sql
SELECT ROUND(AVG(fee), 2) AS avg_fee FROM clubs;
```

```text
 avg_fee
---------
   56.25
(1 row)
```

Instead of typing 56.25, put the query inside `WHERE`.

```sql
SELECT name, fee
FROM clubs
WHERE fee > (SELECT AVG(fee) FROM clubs)
ORDER BY fee DESC;
```

```text
       name       |  fee
------------------+--------
 Robotics Club    | 100.00
 Photography Club |  75.00
(2 rows)
```

A subquery that returns one row and one column is a **scalar subquery**. It can be used wherever a single value fits. If it returns more than one row, PostgreSQL stops with `ERROR:  more than one row returned by a subquery used as an expression`.

### A list with IN

A subquery that returns one column of many rows works with `IN`.

```sql
SELECT name FROM students
WHERE id IN (SELECT student_id FROM memberships WHERE club_id = 1)
ORDER BY name;
```

```text
     name
---------------
 Abebe Kebede
 Dawit Alemu
 Selam Tesfaye
(3 rows)
```

These are the members of the Coding Club. `NOT IN` gives the opposite, but see the warning below.

### EXISTS

`EXISTS` is true if the subquery returns at least one row. The inner query may refer to the outer row. This is a **correlated subquery**.

```sql
SELECT name FROM clubs AS c
WHERE EXISTS (SELECT 1 FROM events AS e WHERE e.club_id = c.id)
ORDER BY name;
```

```text
     name
---------------
 Coding Club
 Debate Club
 Robotics Club
(3 rows)
```

`SELECT 1` is a habit: `EXISTS` only asks whether a row exists, so the selected column does not matter. `NOT EXISTS` finds students with no membership.

```sql
SELECT name FROM students AS s
WHERE NOT EXISTS (SELECT 1 FROM memberships AS m WHERE m.student_id = s.id);
```

```text
    name
-------------
 Marta Haile
(1 row)
```

> Warning: If the list inside `NOT IN (...)` contains even one NULL, the whole test matches no rows. `NOT EXISTS` does not have this problem, so prefer it.

### In the SELECT list and in FROM

A scalar subquery can be a column.

```sql
SELECT c.name,
       (SELECT COUNT(*) FROM events AS e WHERE e.club_id = c.id) AS events
FROM clubs AS c
ORDER BY c.id;
```

```text
       name       | events
------------------+--------
 Coding Club      |      2
 Robotics Club    |      1
 Debate Club      |      1
 Photography Club |      0
(4 rows)
```

A subquery in `FROM` acts like a temporary table and must have an alias.

```sql
SELECT ROUND(AVG(members), 2) AS avg_members
FROM (SELECT club_id, COUNT(*) AS members
      FROM memberships GROUP BY club_id) AS per_club;
```

```text
 avg_members
-------------
        2.33
(1 row)
```

## CASE and COALESCE

`CASE` works like if and else inside a query. It checks conditions in order and returns the value of the first one that is true. `ELSE` is the fallback, and without it the result is NULL. `END` closes it.

```sql
SELECT name, fee,
  CASE
    WHEN fee = 0 THEN 'free'
    WHEN fee < 75 THEN 'cheap'
    ELSE 'standard'
  END AS price_band
FROM clubs
ORDER BY fee;
```

```text
       name       |  fee   | price_band
------------------+--------+------------
 Debate Club      |   0.00 | free
 Coding Club      |  50.00 | cheap
 Photography Club |  75.00 | standard
 Robotics Club    | 100.00 | standard
(4 rows)
```

When you compare one column with exact values, the short form is easier.

```sql
SELECT name, year,
  CASE year WHEN 1 THEN 'First year' WHEN 2 THEN 'Second year' ELSE 'Senior' END AS level
FROM students ORDER BY id;
```

```text
      name     | year |    level
---------------+------+-------------
 Abebe Kebede  |    2 | Second year
 Selam Tesfaye |    1 | First year
 Dawit Alemu   |    3 | Senior
 Hana Girma    |    2 | Second year
 Yonas Bekele  |    2 | Second year
 Marta Haile   |    1 | First year
(6 rows)
```

`CASE` inside an aggregate counts by category in one pass.

```sql
SELECT SUM(CASE WHEN year = 1 THEN 1 ELSE 0 END) AS first_year,
       SUM(CASE WHEN year >= 2 THEN 1 ELSE 0 END) AS older
FROM students;
```

```text
 first_year | older
------------+-------
          2 |     4
(1 row)
```

`COALESCE(a, b, ...)` returns the first value that is not NULL. It replaces missing values: `COALESCE(email, 'no email')` shows `no email` for Marta.

## Views and UNION

### Views

A **view** is a saved query with a name. You use it like a table, but it stores no data. It runs the query each time.

```sql
CREATE VIEW club_summary AS
SELECT c.id, c.name, c.fee, COUNT(m.student_id) AS members
FROM clubs AS c
LEFT JOIN memberships AS m ON m.club_id = c.id
GROUP BY c.id, c.name, c.fee;
```

```text
CREATE VIEW
```

```sql
SELECT name, members FROM club_summary WHERE members >= 2 ORDER BY name;
```

```text
     name      | members
---------------+---------
 Coding Club   |       3
 Debate Club   |       2
 Robotics Club |       2
(3 rows)
```

Views hide long joins and give everyone the same definition. Remove one with `DROP VIEW club_summary;`. Use `CREATE OR REPLACE VIEW` to change it.

### UNION, INTERSECT and EXCEPT

These stack the results of two queries. Both must have the same number of columns with compatible types. Members of the Coding Club (students 1, 2, 3) and of the Robotics Club (students 1, 5):

```sql
SELECT student_id FROM memberships WHERE club_id = 1
UNION
SELECT student_id FROM memberships WHERE club_id = 2
ORDER BY student_id;
```

```text
 student_id
------------
          1
          2
          3
          5
(4 rows)
```

- `UNION` removes duplicate rows. Student 1 appears once.
- `UNION ALL` keeps duplicates, so student 1 appears twice (5 rows). It is faster.
- `INTERSECT` keeps rows found in both: student 1.
- `EXCEPT` keeps rows of the first query that are not in the second: students 2 and 3.

## WITH and window functions

### Common table expressions

A **common table expression** (CTE) gives a subquery a name at the top of the query with `WITH`. The query reads like steps, from top to bottom.

```sql
WITH club_members AS (
  SELECT club_id, COUNT(*) AS members
  FROM memberships
  GROUP BY club_id
)
SELECT c.name, cm.members
FROM club_members AS cm
JOIN clubs AS c ON c.id = cm.club_id
WHERE cm.members > (SELECT AVG(members) FROM club_members);
```

```text
    name     | members
-------------+---------
 Coding Club |       3
(1 row)
```

`club_members` exists only for this one query. It is used twice: in the join, and to get the average (2.33). Separate several CTEs with commas: `WITH a AS (...), b AS (...) SELECT ...`. Later ones may use earlier ones.

### Window functions

A **window function** calculates over a set of related rows but keeps every row, unlike `GROUP BY`, which collapses them. The key is `OVER (...)`.

```sql
SELECT name, department, year,
       ROW_NUMBER() OVER (PARTITION BY department ORDER BY year DESC, name) AS place
FROM students
ORDER BY department, place;
```

```text
     name      |      department      | year | place
---------------+----------------------+------+-------
 Dawit Alemu   | Computer Science     |    3 |     1
 Abebe Kebede  | Computer Science     |    2 |     2
 Marta Haile   | Computer Science     |    1 |     3
 Hana Girma    | Information Systems  |    2 |     1
 Yonas Bekele  | Software Engineering |    2 |     1
 Selam Tesfaye | Software Engineering |    1 |     2
(6 rows)
```

`PARTITION BY department` restarts the counting in each department. `ORDER BY` inside `OVER` sets the order used for counting. `ROW_NUMBER()` gives 1, 2, 3 with no ties. `RANK()` gives tied rows the same number and then skips. Over `club_summary`, `RANK() OVER (ORDER BY members DESC)` gives 1, 2, 2, 4. Other common ones are `SUM(x) OVER ()` for a total on every row, and `LAG(x)` for the previous row.

## Common mistakes

1. A subquery returning many rows where one is needed: `WHERE fee = (SELECT fee FROM clubs)` gives `ERROR:  more than one row returned by a subquery used as an expression`. Use `IN`, or `MAX` and `MIN`.
2. No alias on a `FROM` subquery: `ERROR:  subquery in FROM must have an alias`. Add `AS per_club`.
3. Different column counts in `UNION`: `ERROR:  each UNION query must have the same number of columns`.
4. A window function in `WHERE`: `ERROR:  window functions are not allowed in WHERE`. Put the query in a CTE and filter outside it.

## Try it

1. Write a `CASE` that labels each club `big` when it has 3 or more members and `small` otherwise, using the `club_summary` view. Expected: Coding Club is big, the other three are small.
2. Find the students who are not leaders of any club, using `NOT IN (SELECT student_id FROM memberships WHERE role = 'leader')`. Expected: Selam, Hana and Marta.

## Exercises

1. List the events of clubs whose fee is above the average fee, using a subquery.
2. Use `UNION ALL` to make one list of student names with the label `student` and club names with the label `club`.
3. With a CTE, find the club with the most events, and show its name and the count.

## Quick check

- What is the difference between `UNION` and `UNION ALL`? Answer: `UNION` removes duplicate rows. `UNION ALL` keeps them.
- Does a view store data? Answer: No. It stores a query that runs each time you use the view.
- How is a window function different from `GROUP BY`? Answer: It keeps every row and adds a calculated value, while `GROUP BY` collapses rows into one per group.

## Recap

- A subquery is a `SELECT` in parentheses. It can give one value, a list for `IN`, an `EXISTS` test, a column or a temporary table.
- `CASE WHEN ... THEN ... ELSE ... END` picks a value by conditions, and `COALESCE` replaces NULL.
- A view saves a query under a name. `UNION`, `INTERSECT` and `EXCEPT` combine results of queries.
- `WITH` names steps as CTEs, which makes long queries easy to read.
- Window functions with `OVER` calculate across rows without collapsing them.
