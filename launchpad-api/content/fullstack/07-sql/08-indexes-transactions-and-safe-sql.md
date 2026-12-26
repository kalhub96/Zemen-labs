---
title: Indexes, Transactions and Safe SQL
minutes: 45
---
A correct database must also be fast, consistent and safe. In this lesson you will speed up queries with indexes and check them with `EXPLAIN`, group statements into transactions that succeed or fail as one, and stop SQL injection by using parameterized queries from Node.js.

## Indexes

Without help, PostgreSQL finds a row by reading the whole table, row by row. This is a **sequential scan**. On 6 students that is instant, but on 100000 it is slow. An **index** is a separate sorted structure, like the index at the back of a book: it lets the database jump to the right place. PostgreSQL uses a **B-tree**, a balanced tree that finds a value in a few steps even in millions of rows.

Make a big practice table. `generate_series(1, 100000)` produces the numbers 1 to 100000.

```sql
CREATE TABLE big_students (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name   text NOT NULL,
  email  text NOT NULL
);

INSERT INTO big_students (name, email)
SELECT 'Student ' || n, 'user' || n || '@example.com'
FROM generate_series(1, 100000) AS n;
```

```text
CREATE TABLE
INSERT 0 100000
```

### EXPLAIN

`EXPLAIN` shows the plan PostgreSQL would use, without running the query. `EXPLAIN ANALYZE` runs it and adds real times.

```sql
EXPLAIN ANALYZE
SELECT * FROM big_students WHERE email = 'user4242@example.com';
```

```text
 Seq Scan on big_students  (cost=0.00..2137.00 rows=1 width=36) (actual time=8.512..12.804 rows=1 loops=1)
   Filter: (email = 'user4242@example.com'::text)
   Rows Removed by Filter: 99999
 Planning Time: 0.080 ms
 Execution Time: 12.830 ms
```

How to read it: `Seq Scan` means the whole table was read. `Rows Removed by Filter: 99999` means it looked at every row and threw away all but one. `cost` is an internal estimate with no unit, and `actual time` is in milliseconds. Your numbers will differ. The shape is what matters.

### CREATE INDEX

```sql
CREATE INDEX idx_big_students_email ON big_students (email);
```

```text
CREATE INDEX
```

The form is `CREATE INDEX name ON table (column);`. Run the same `EXPLAIN ANALYZE` again.

```text
 Index Scan using idx_big_students_email on big_students  (cost=0.42..8.44 rows=1 width=36) (actual time=0.040..0.041 rows=1 loops=1)
   Index Cond: (email = 'user4242@example.com'::text)
 Planning Time: 0.150 ms
 Execution Time: 0.060 ms
```

It is now an `Index Scan`, and the time drops from about 13 ms to under 1 ms. The gap grows with the table.

### Kinds and rules

- `PRIMARY KEY` and `UNIQUE` create an index automatically.
- `CREATE UNIQUE INDEX` also forbids duplicates.
- A **composite index** covers several columns: `CREATE INDEX idx_events_club_date ON events (club_id, event_date);`. It helps queries that filter on `club_id`, or on `club_id` and `event_date`, but not on `event_date` alone.
- `DROP INDEX idx_big_students_email;` removes an index.

When to add one: columns used in `WHERE`, in `JOIN ... ON` (foreign keys such as `memberships.club_id`), and in `ORDER BY` on big tables.

When not to: tiny tables, where a scan is already fast, and columns with few different values. Every index uses disk space and makes each `INSERT`, `UPDATE` and `DELETE` a little slower, because the index must be updated too.

> Warning: An index is not used when you wrap the column in a function, as in `WHERE LOWER(email) = 'x'`, or when a pattern starts with a wildcard, as in `LIKE '%gmail.com'`. Create an index on the expression instead: `CREATE INDEX ON big_students (LOWER(email));`.

Clean up with `DROP TABLE big_students;`.

## Transactions

A **transaction** is a group of statements that succeed together or fail together. Think of moving the leader role of the Coding Club from Abebe (student 1) to Selam (student 2). That takes two updates. If the program crashes between them, the club has two leaders or none.

```sql
BEGIN;
UPDATE memberships SET role = 'member' WHERE student_id = 1 AND club_id = 1;
UPDATE memberships SET role = 'leader' WHERE student_id = 2 AND club_id = 1;
COMMIT;
```

```text
BEGIN
UPDATE 1
UPDATE 1
COMMIT
```

`BEGIN` starts the transaction. Changes are visible only to you until `COMMIT` makes them permanent for everyone. Swap the ids and run it again to restore Abebe as leader.

### ROLLBACK

`ROLLBACK` throws away everything since `BEGIN`. It is the undo button for mistakes.

```sql
BEGIN;
DELETE FROM memberships WHERE club_id = 1;
SELECT COUNT(*) FROM memberships WHERE club_id = 1;
ROLLBACK;
SELECT COUNT(*) FROM memberships WHERE club_id = 1;
```

```text
BEGIN
DELETE 3
 count
-------
     0
(1 row)

ROLLBACK
 count
-------
     3
(1 row)
```

Inside the transaction the rows looked deleted. After `ROLLBACK` all 3 are back. This is the safe way to try a risky `UPDATE` or `DELETE`: look at the result, then choose `COMMIT` or `ROLLBACK`.

Outside `BEGIN`, psql is in **autocommit** mode: each statement is its own tiny transaction and is saved at once. If a statement fails inside a transaction, the rest are refused until you roll back.

```text
ERROR:  current transaction is aborted, commands ignored until end of transaction block
```

A `SAVEPOINT name;` marks a point inside a transaction, and `ROLLBACK TO name;` returns to it without losing earlier work.

### ACID

Databases promise four properties, remembered as **ACID**:

- **Atomicity**: all statements of a transaction happen, or none.
- **Consistency**: the data always obeys the rules (constraints, foreign keys). A transaction that would break them fails.
- **Isolation**: transactions running at the same time do not see each other's unfinished work. The default level in PostgreSQL, `READ COMMITTED`, shows you only committed changes.
- **Durability**: once `COMMIT` returns, the data survives a crash or power cut.

## SQL injection and safe queries

**SQL injection** happens when a program builds SQL by gluing user input into the text. The input can then change the meaning of the command. It is one of the most common and most damaging web security flaws, and it is easy to prevent.

First the unsafe pattern, using the `pg` package in Node.js. Never write this.

```js
// UNSAFE: user input becomes part of the SQL text
async function findClubUnsafe(name) {
  const sql = "SELECT id, name, fee FROM clubs WHERE name = '" + name + "'";
  const result = await pool.query(sql);
  return result.rows;
}
```

For `Coding Club` it works. For a harmless name like `Women's Club` the quote ends the text early and the database reports `ERROR:  syntax error at or near "s"`. That bug shows the real problem: the user controls part of the command. A person who wants to cause harm can use the same hole to read or change data you never meant to share.

### Parameterized queries

The fix is to send the SQL and the values separately. Put a placeholder `$1`, `$2` in the text and pass the values in an array.

```js
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function findClub(name) {
  const result = await pool.query(
    'SELECT id, name, fee FROM clubs WHERE name = $1',
    [name]
  );
  return result.rows;
}

async function addStudent(name, email, department, year) {
  await pool.query(
    'INSERT INTO students (name, email, department, year) VALUES ($1, $2, $3, $4)',
    [name, email, department, year]
  );
}

console.log(await findClub("Women's Club"));
```

```text
[]
```

The query text is fixed and the database compiles it first. The values arrive later and are treated only as data, never as SQL, so quotes and strange characters are harmless. `Women's Club` simply finds nothing. This works with `await` at the top of an ES module file (`.mjs`, or `"type": "module"` in `package.json`).

```bash
npm install pg
export DATABASE_URL="postgres://app_user:your_password@localhost:5432/campus_clubs"
node clubs.mjs
```

> Tip: Keep the connection string in an environment variable, never in code you push to GitHub.

### More safety rules

- Use placeholders for every value that came from outside: forms, URLs, JSON bodies, headers.
- Placeholders work only for values. You cannot write `ORDER BY $1` or a table name. For those, check the input against a fixed list in your code, for example allow only `name` or `fee` as the sort column.
- Give your app its own database user with only the rights it needs, not the `postgres` superuser.

```sql
CREATE ROLE app_user LOGIN PASSWORD 'choose_a_strong_password';
GRANT SELECT, INSERT, UPDATE ON students, clubs, memberships, events TO app_user;
```

```text
CREATE ROLE
GRANT
```

This user cannot `DROP` a table or `DELETE` a student, so even a mistake in your code does limited harm. A denied action looks like `ERROR:  permission denied for table students`.

## Common mistakes

1. Indexing everything. Writes slow down and the disk fills. Index the columns you search and join on.
2. `CREATE INDEX idx_big_students_email ...` twice gives `ERROR:  relation "idx_big_students_email" already exists`. Use another name or `IF NOT EXISTS`.
3. A unique index on data that already has duplicates gives `ERROR:  could not create unique index` with `DETAIL:  Key (email)=(a@example.com) is duplicated.` Fix the data first.
4. Forgetting `COMMIT`. Your session sees the change, other sessions do not, and closing the connection rolls it back. If psql prints `WARNING:  there is no transaction in progress` you used `COMMIT` without `BEGIN`.
5. A wrong number of parameters in Node gives `error: bind message supplies 1 parameters, but prepared statement "" requires 2`. Count your `$` markers and array items.

## Try it

1. In psql, create `big_students` as above and run `EXPLAIN ANALYZE` on the email search. You should see `Seq Scan`. Create the index and run it again. You should see `Index Scan` and a much lower time.
2. Open a transaction, run `UPDATE clubs SET fee = 0;`, check with `SELECT name, fee FROM clubs;`, then `ROLLBACK`. Check that the fees are back (50, 100, 0, 75).

## Exercises

1. Write a composite index that helps this query: events of one club between two dates. Say which column goes first and why.
2. Write a transaction that adds a new student and, in the same transaction, makes them a member of club 3. What happens to the student if the second insert fails and you roll back?
3. Rewrite `"SELECT * FROM events WHERE club_id = " + clubId` in Node with a parameter, and explain why the new version is safe.

## Quick check

- What does `Seq Scan` mean in an EXPLAIN plan? Answer: PostgreSQL reads every row of the table to find matches.
- What does `ROLLBACK` do? Answer: It cancels every change made since `BEGIN`.
- Why are parameterized queries safe? Answer: The SQL text and the values travel separately, so a value can never become part of the command.

## Recap

- An index is a sorted structure that lets PostgreSQL find rows without reading the whole table. It speeds up reads and slows down writes a little.
- `EXPLAIN ANALYZE` shows whether a query uses a `Seq Scan` or an `Index Scan`, and how long it takes.
- `BEGIN`, `COMMIT` and `ROLLBACK` group statements so they succeed or fail together.
- ACID means atomicity, consistency, isolation and durability.
- Never build SQL with string concatenation. Use `$1` placeholders with a values array, check names against allow lists, and connect with a limited database user.
