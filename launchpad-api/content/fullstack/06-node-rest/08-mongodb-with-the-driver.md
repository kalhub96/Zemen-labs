---
title: MongoDB with the Node driver
minutes: 45
---
Until now our Events API kept data in an array, so everything vanished when the server stopped. MongoDB is a database that stores data on disk and the official `mongodb` driver lets Node talk to it. In this lesson you will connect, create, read, update and delete documents, understand ObjectId and indexes, and move the Events API to MongoDB.

## What MongoDB stores

MongoDB is a **document database**. A **document** looks like a JavaScript object. It is stored as BSON, a binary form of JSON that also knows dates and ids.

- A **document** is one record, like one event.
- A **collection** is a group of documents, like `events`. It is similar to a table in SQL, but it does not force one shape.
- A **database** holds many collections.

Every document has a unique `_id`. If you do not give one, MongoDB makes it for you.

### Local or Atlas

You need a MongoDB server to connect to. There are two easy ways:

- **Atlas**: a free hosted cluster at `https://www.mongodb.com/atlas`. Create a cluster, add a database user, allow your IP under Network Access, then copy the connection string.
- **Local**: MongoDB Community Server, on port 27017.

## Install and connect

Use Node 22 and the driver version 7:

```bash
npm install mongodb
```

A **connection string** (also called a URI) tells the driver where the server is and how to log in.

```text
mongodb://localhost:27017
mongodb+srv://ruth:MyPassword@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority
```

- `mongodb://` is a normal address: host and port.
- `mongodb+srv://` is used by Atlas. No port is needed.
- `ruth:MyPassword@` is the user and password. Encode special characters: `@` becomes `%40`.

> Warning: A connection string with a password is a secret. Keep it in `.env`, never in code or Git.

Create `.env`:

```text
MONGODB_URI=mongodb://localhost:27017
DB_NAME=zemen
```

Create `connect.js`:

```js
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

await client.connect();
const result = await client.db(process.env.DB_NAME).command({ ping: 1 });
console.log(result);

await client.close();
```

Node 22 can read `.env` with a flag:

```bash
node --env-file=.env connect.js
```

```text
{ ok: 1 }
```

- `new MongoClient(uri)` makes a client. It does not connect yet.
- `client.connect()` opens connections. Top level `await` works in ES modules.
- `client.db(name)` picks a database. It is created when you first save data.
- `command({ ping: 1 })` asks the server to answer. `{ ok: 1 }` means success.

> Note: Make one `MongoClient` for the whole app. Never one per request.

## Create documents

Get a collection with `db.collection("events")`. It does not need to exist first.

```js
const db = client.db(process.env.DB_NAME);
const events = db.collection("events");

const result = await events.insertOne({ title: "Intro to Git", room: "Lab 2", seats: 30 });
console.log(result);
```

```text
{
  acknowledged: true,
  insertedId: new ObjectId('665f1c2e9b1e8a0012a4c7d1')
}
```

`insertedId` is the `_id` MongoDB made. `insertMany([a, b])` adds many.

## Read documents

### find

`find(filter)` returns a **cursor**, a pointer that reads results in batches. Call `.toArray()` to get a normal array.

```js
const lab = await events.find({ room: "Lab 2" }).toArray();
console.log(lab);
```

```text
[ { _id: new ObjectId('665f1c2e9b1e8a0012a4c7d1'), title: 'Intro to Git', room: 'Lab 2', seats: 30 } ]
```

The filter is an object. `{ room: "Lab 2" }` means room equals Lab 2. `{}` matches everything.

### Operators, sort, limit

Operators start with `$`:

- `$gt`, `$gte`, `$lt`, `$lte`: greater, less.
- `$ne` not equal, `$in` in a list, `$regex` text pattern.

```js
const big = await events
  .find({ seats: { $gte: 50 } })
  .sort({ seats: -1 })
  .limit(10)
  .project({ title: 1, seats: 1, _id: 0 })
  .toArray();
```

```text
[ { title: 'Hackathon', seats: 120 }, { title: 'React night', seats: 80 } ]
```

- `sort({ seats: -1 })`: biggest first (`1` is smallest first).
- `skip(n)` and `limit(n)`: paging.
- `project(...)`: `1` include a field, `0` leave it out.

### findOne

```js
const one = await events.findOne({ title: "Hackathon" });
console.log(one.seats);
```

`findOne` returns the first match or `null`. Always check for `null` before you use the result.

## Update and delete

### updateOne

```js
const r = await events.updateOne(
  { title: "Hackathon" },
  { $set: { seats: 150 } },
);
console.log(r);
```

```text
{ acknowledged: true, modifiedCount: 1, upsertedId: null, upsertedCount: 0, matchedCount: 1 }
```

The first argument is the filter. The second is the change, with an **update operator**:

- `$set`: set fields to new values.
- `$inc`: add a number, like `{ $inc: { seats: -1 } }`.

`matchedCount` is how many documents the filter found. If 0, return 404.

> Warning: A plain `{ seats: 150 }` as the second argument throws `Update document requires atomic operators`. Wrap it in `$set`.

`updateMany` changes all matches. `findOneAndUpdate(filter, update, { returnDocument: "after" })` returns the changed document, or `null`.

### deleteOne

```js
const d = await events.deleteOne({ title: "Hackathon" });
console.log(d);
```

```text
{ acknowledged: true, deletedCount: 1 }
```
`deletedCount` of 0 means nothing matched. `deleteMany(filter)` removes all matches, and `deleteMany({})` empties the collection.

## ObjectId

The `_id` is not a string. It is an `ObjectId`: 12 bytes, printed as 24 hex characters.

URLs give you a string, so you must convert it before you search:

```js
import { ObjectId } from "mongodb";

const id = "665f1c2e9b1e8a0012a4c7d1";
const event = await events.findOne({ _id: new ObjectId(id) });
```

With the plain string, `findOne({ _id: id })` quietly returns `null`.

A bad string throws:

```text
BSONError: input must be a 24 character hex string, 12 byte Uint8Array, or an integer
```

Check first with a strict pattern: `/^[0-9a-f]{24}$/i.test(id)`. (`ObjectId.isValid` also accepts some 12 character strings.)


## Indexes

An **index** is a sorted shortcut. Without one, MongoDB reads every document to answer a query. Indexes also enforce rules.

```js
await events.createIndex({ room: 1 });
await db.collection("users").createIndex({ email: 1 }, { unique: true });
```

- `{ room: 1 }` makes searches by room fast.
- `{ unique: true }` makes MongoDB refuse two users with the same email. Two requests at the same moment can both pass a check in your code, so this is the real protection.

A duplicate throws an error with `code` 11000:

```text
MongoServerError: E11000 duplicate key error collection: zemen.users index: email_1 dup key: { email: "ruth@example.com" }
```

Catch it with `if (err.code === 11000)` and answer 409. Lesson 9 shows this.

`createIndex` is safe to run again, so run it when the app starts.

## Wire it into Express

`db.js` connects once and shares the database:

```js
import { MongoClient } from "mongodb";

let client, db;

export async function connectDb(uri, name) {
  client = new MongoClient(uri);
  await client.connect();
  db = client.db(name);
  await db.collection("events").createIndex({ room: 1 });
  return db;
}

export const getDb = () => db;

export const closeDb = () => client?.close();
```

Make `server.js`. Start listening only after the database is ready:

```js
import { app } from "./app.js";
import { connectDb } from "./db.js";

await connectDb(process.env.MONGODB_URI, process.env.DB_NAME);
app.listen(3000, () => console.log("http://localhost:3000"));
```

Now the routes in `routes/events.js`. They use `HttpError`, `validateBody` and `eventSchema` from lesson 7 (import them from small files).

```js
import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";

export const router = Router();
const col = () => getDb().collection("events");

function toId(raw) {
  if (!/^[0-9a-f]{24}$/i.test(raw)) throw new HttpError(404, "Event not found");
  return new ObjectId(raw);
}

router.get("/:id", async (req, res) => {
  const event = await col().findOne({ _id: toId(req.params.id) });
  if (!event) throw new HttpError(404, "Event not found");
  res.json(event);
});

router.post("/", validateBody(eventSchema), async (req, res) => {
  const event = { ...req.body, createdAt: new Date() };
  const { insertedId } = await col().insertOne(event);
  res.status(201).json({ _id: insertedId, ...event });
});
```

```js
router.patch("/:id", validateBody(eventSchema.partial()), async (req, res) => {
  const updated = await col().findOneAndUpdate(
    { _id: toId(req.params.id) },
    { $set: req.body },
    { returnDocument: "after" },
  );
  if (!updated) throw new HttpError(404, "Event not found");
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const { deletedCount } = await col().deleteOne({ _id: toId(req.params.id) });
  if (deletedCount === 0) throw new HttpError(404, "Event not found");
  res.status(204).end();
});
```

In `app.js` add `app.use("/api/events", router)`. In Express 5 a failed database call in an `async` route reaches your error handler, so no `try` and `catch` is needed.

## Common mistakes

1. Searching by `_id` with a string. `findOne({ _id: "665f..." })` returns `null`. Use `new ObjectId(id)`.
2. Forgetting `toArray()`. `events.find()` prints a `FindCursor` object, not your data.
3. Updating without `$set`: `Update document requires atomic operators`.
4. Wrong password or blocked IP on Atlas: `MongoServerError: bad auth : Authentication failed.` or `MongoServerSelectionError`. Check the password and Network Access.

## Try it

1. Create a free Atlas cluster, or start a local MongoDB, and run `connect.js` until you see `{ ok: 1 }`.
2. Move your Events API to the routes above.
3. With curl, create an event, copy its `_id`, then read, patch and delete it.

Expected after the delete and a new read:

```text
{"error":"Event not found"}
```

Restart the server. Your earlier events are still there.

## Exercises

1. Add `?room=Lab%202` filtering and `?page` and `?limit` using `skip` and `limit`.
2. Add `POST /api/events/:id/registrations`: `updateOne` with filter `{ _id, seats: { $gt: 0 } }` and `$inc: { seats: -1 }`. Return 409 when `matchedCount` is 0.
3. Add a unique index on `{ title: 1, room: 1 }` and return 409 on duplicates.

## Quick check

- What does `find()` return? Answer: A cursor. Call `toArray()` to get an array.
- Why does `findOne({ _id: "665f..." })` return null? Answer: The `_id` is an ObjectId, and a string never matches it. Use `new ObjectId(id)`.
- Which tool stops two users from sharing an email? Answer: A unique index. A check in code alone can fail when two requests arrive together.

## Recap

- MongoDB stores documents in collections. The driver gives you `insertOne`, `find`, `findOne`, `updateOne` and `deleteOne`.
- Make one `MongoClient`, keep the URI in `.env`, and never commit secrets.
- Use `$set` for updates, check `matchedCount` and `deletedCount`, and convert ids with `ObjectId`.
- Indexes make queries fast, and unique indexes enforce rules. Duplicates throw code 11000.
- Connect first, then listen.
