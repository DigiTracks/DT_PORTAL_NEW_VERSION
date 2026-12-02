import { describe, expect, it } from "vitest";
import { purgeExpiredRows } from "../src/retention";
import { createTestDatabase, seedLead } from "./helpers";

const now = Date.parse("2026-11-25T12:00:00.000Z");

function iso(offsetDays: number): string {
  return new Date(now + offsetDays * 86_400_000).toISOString();
}

describe("retention", () => {
  it("purges idempotency keys older than the retention window", async () => {
    const database = createTestDatabase();
    await seedLead(database, {}, "key-old");
    const oldLead = (await database.db.prepare<{ id: string }>("SELECT id FROM leads LIMIT 1").first())!;
    await database.db
      .prepare("UPDATE idempotency_keys SET created_at = ? WHERE lead_id = ?")
      .bind(iso(-31), oldLead.id)
      .run();
    await seedLead(database, {}, "key-new");

    await purgeExpiredRows(database.db, now);

    expect(database.count("SELECT COUNT(*) AS count FROM idempotency_keys WHERE lead_id = ?", oldLead.id)).toBe(0);
    expect(database.count("SELECT COUNT(*) AS count FROM idempotency_keys")).toBe(1);
  });

  it("purges demo grants whose expiry is past the grace window", async () => {
    const database = createTestDatabase();
    const insert = database.db
      .prepare("INSERT INTO demo_grants (id, token_hash, product_id, lead_id, expires_at, single_use, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    await insert.bind("g1", "t1", "unify", null, iso(-31), 1, iso(-32), iso(-32)).run();
    await insert.bind("g2", "t2", "unify", null, iso(1), 1, iso(0), iso(0)).run();

    await purgeExpiredRows(database.db, now);

    expect(database.count("SELECT COUNT(*) AS count FROM demo_grants WHERE id = ?", "g1")).toBe(0);
    expect(database.count("SELECT COUNT(*) AS count FROM demo_grants WHERE id = ?", "g2")).toBe(1);
  });

  it("purges closed leads after two years but keeps leads still awaiting delivery", async () => {
    const database = createTestDatabase();
    await seedLead(database, {}, "key-closed-old");
    const closed = (await database.db.prepare<{ id: string }>("SELECT id FROM leads LIMIT 1").first())!;
    await database.db.prepare("UPDATE leads SET received_at = ? WHERE id = ?").bind(iso(-731), closed.id).run();
    await database.db.prepare("UPDATE outbox SET status = 'dead_letter' WHERE lead_id = ?").bind(closed.id).run();

    await seedLead(database, {}, "key-pending-old");
    const pending = (await database.db.prepare<{ id: string }>("SELECT id FROM leads WHERE id != ? LIMIT 1").bind(closed.id).first())!;
    await database.db.prepare("UPDATE leads SET received_at = ? WHERE id = ?").bind(iso(-731), pending.id).run();

    const result = await purgeExpiredRows(database.db, now);

    expect(result.leadsPurged).toBe(1);
    expect(database.count("SELECT COUNT(*) AS count FROM leads WHERE id = ?", closed.id)).toBe(0);
    expect(database.count("SELECT COUNT(*) AS count FROM leads WHERE id = ?", pending.id)).toBe(1);
  });

  it("keeps rows inside the window and is idempotent", async () => {
    const database = createTestDatabase();
    await seedLead(database, {}, "key-keep");

    await purgeExpiredRows(database.db, now);
    await purgeExpiredRows(database.db, now);

    expect(database.count("SELECT COUNT(*) AS count FROM idempotency_keys")).toBe(1);
    expect(database.count("SELECT COUNT(*) AS count FROM leads")).toBe(1);
  });
});
