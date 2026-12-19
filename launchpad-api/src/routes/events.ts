import { Router } from "express";
import type { ObjectId } from "mongodb";
import { z } from "zod";
import { toObjectId, type ClubEvent, type Database } from "../db.js";
import { eventCreate, eventPatch, publicEvent } from "../lib/content.js";
import { AppError, notFound } from "../lib/errors.js";
import { parse } from "../lib/validate.js";
import { requireAuth, requireRole } from "../middleware/session.js";

export function eventsRouter(db: Database) {
  const r = Router();
  r.use(requireAuth);

  /** Adds the going count and whether the signed in user is going. */
  async function present(events: ClubEvent[], tenantId: ObjectId, userId: ObjectId) {
    if (!events.length) return [];
    const ids = events.map((e) => e._id);
    const [counts, mine] = await Promise.all([
      db.rsvps
        .aggregate<{ _id: ObjectId; n: number }>([{ $match: { tenantId, eventId: { $in: ids } } }, { $group: { _id: "$eventId", n: { $sum: 1 } } }])
        .toArray(),
      db.rsvps.find({ tenantId, eventId: { $in: ids }, userId }).toArray(),
    ]);
    const going = new Map(counts.map((c) => [String(c._id), c.n]));
    const mineSet = new Set(mine.map((m) => String(m.eventId)));
    return events.map((e) => publicEvent(e, going.get(String(e._id)) ?? 0, mineSet.has(String(e._id))));
  }

  async function load(idParam: string, tenantId: ObjectId) {
    const id = toObjectId(idParam);
    const event = id && (await db.events.findOne({ _id: id, tenantId }));
    if (!event) throw notFound();
    return event;
  }

  r.get("/", async (req, res) => {
    const q = parse(
      z.object({
        when: z.enum(["upcoming", "past", "all"]).default("upcoming"),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
      }),
      req.query,
    );
    const me = req.auth!.user;
    const filter: Record<string, unknown> = { tenantId: me.tenantId };
    if (q.when === "upcoming") filter.startsAt = { $gte: new Date() };
    if (q.when === "past") filter.startsAt = { $lt: new Date() };
    const [items, total] = await Promise.all([
      db.events.find(filter).sort({ startsAt: q.when === "past" ? -1 : 1, _id: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).toArray(),
      db.events.countDocuments(filter),
    ]);
    res.json({ items: await present(items, me.tenantId, me._id), page: q.page, limit: q.limit, total });
  });

  r.get("/:id", async (req, res) => {
    const me = req.auth!.user;
    const event = await load(req.params.id, me.tenantId);
    res.json((await present([event], me.tenantId, me._id))[0]);
  });

  r.post("/", requireRole("admin"), async (req, res) => {
    const body = parse(eventCreate, req.body);
    const me = req.auth!.user;
    const now = new Date();
    const doc = { ...body, tenantId: me.tenantId, createdAt: now, updatedAt: now };
    const { insertedId } = await db.events.insertOne(doc as never);
    res.status(201).json(publicEvent({ ...doc, _id: insertedId }, 0, false));
  });

  r.patch("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const body = parse(eventPatch, req.body);
    const me = req.auth!.user;
    const event = await db.events.findOneAndUpdate({ _id: id, tenantId: me.tenantId }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!event) throw notFound();
    res.json((await present([event], me.tenantId, me._id))[0]);
  });

  r.delete("/:id", requireRole("admin"), async (req, res) => {
    const id = toObjectId(req.params.id);
    if (!id) throw notFound();
    const me = req.auth!.user;
    const { deletedCount } = await db.events.deleteOne({ _id: id, tenantId: me.tenantId });
    if (!deletedCount) throw notFound();
    await db.rsvps.deleteMany({ tenantId: me.tenantId, eventId: id });
    res.status(204).end();
  });

  // RSVP. Safe to repeat: going twice still counts once.
  r.post("/:id/rsvp", async (req, res) => {
    const me = req.auth!.user;
    const event = await load(req.params.id, me.tenantId);
    if (event.startsAt.getTime() < Date.now()) throw new AppError(409, "This event has already started");
    if (event.capacity !== null) {
      const already = await db.rsvps.findOne({ tenantId: me.tenantId, eventId: event._id, userId: me._id });
      const count = await db.rsvps.countDocuments({ tenantId: me.tenantId, eventId: event._id });
      if (!already && count >= event.capacity) throw new AppError(409, "This event is full");
    }
    await db.rsvps.updateOne(
      { tenantId: me.tenantId, eventId: event._id, userId: me._id },
      { $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    res.json((await present([event], me.tenantId, me._id))[0]);
  });

  r.delete("/:id/rsvp", async (req, res) => {
    const me = req.auth!.user;
    const event = await load(req.params.id, me.tenantId);
    await db.rsvps.deleteOne({ tenantId: me.tenantId, eventId: event._id, userId: me._id });
    res.json((await present([event], me.tenantId, me._id))[0]);
  });

  return r;
}
