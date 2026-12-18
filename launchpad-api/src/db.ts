import { MongoClient, ObjectId, type Collection, type Db } from "mongodb";
import type { Prefs } from "./lib/prefs.js";

export type Role = "admin" | "mentor" | "student";

export type Tenant = { _id: ObjectId; slug: string; name: string; allowSignup?: boolean; createdAt: Date };

export type User = {
  _id: ObjectId;
  tenantId: ObjectId;
  email: string;
  name: string;
  role: Role;
  status: "active" | "disabled";
  passwordHash: string;
  failedLogins: number;
  lockedUntil: Date | null;
  prefs?: Prefs;
  createdAt: Date;
  updatedAt: Date;
};

export type Session = {
  _id: ObjectId;
  tokenHash: string;
  userId: ObjectId;
  tenantId: ObjectId;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  userAgent: string;
};

export type Database = {
  client: MongoClient;
  db: Db;
  tenants: Collection<Tenant>;
  users: Collection<User>;
  sessions: Collection<Session>;
};

export async function connect(uri: string, dbName: string): Promise<Database> {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const database: Database = {
    client,
    db,
    tenants: db.collection<Tenant>("tenants"),
    users: db.collection<User>("users"),
    sessions: db.collection<Session>("sessions"),
  };
  await ensureIndexes(database);
  return database;
}

export async function ensureIndexes(d: Database) {
  await d.tenants.createIndex({ slug: 1 }, { unique: true });
  // Email is unique inside a tenant, not across tenants.
  await d.users.createIndex({ tenantId: 1, email: 1 }, { unique: true });
  await d.users.createIndex({ tenantId: 1, role: 1, createdAt: -1 });
  await d.sessions.createIndex({ tokenHash: 1 }, { unique: true });
  await d.sessions.createIndex({ userId: 1 });
  await d.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}

export const toObjectId = (id: string): ObjectId | null => (ObjectId.isValid(id) && String(new ObjectId(id)) === id ? new ObjectId(id) : null);
