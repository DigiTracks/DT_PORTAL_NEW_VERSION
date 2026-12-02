import type { D1Database } from "./types";

export interface RetentionWindow {
  /** Days to keep idempotency keys past their creation. */
  idempotencyDays: number;
  /** Days to keep demo grants past their expiry before cleanup. */
  demoGrantGraceDays: number;
  /** Days to keep a closed lead and its delivery history. */
  leadDays: number;
}

export const defaultRetention: RetentionWindow = {
  idempotencyDays: 30,
  demoGrantGraceDays: 30,
  leadDays: 730
};

/**
 * Deletes rows whose retention window has passed. Idempotent and safe to run on
 * every scheduled repair. Failures must never interrupt delivery work, so
 * callers should swallow errors from this purge.
 */
export async function purgeExpiredRows(
  db: D1Database,
  now: number = Date.now(),
  window: RetentionWindow = defaultRetention
): Promise<{ idempotencyPurged: number; demoGrantsPurged: number; leadsPurged: number }> {
  const idempotencyCutoff = new Date(now - window.idempotencyDays * 86_400_000).toISOString();
  const demoCutoff = new Date(now - window.demoGrantGraceDays * 86_400_000).toISOString();
  const leadCutoff = new Date(now - window.leadDays * 86_400_000).toISOString();
  const idempotency = await db
    .prepare("DELETE FROM idempotency_keys WHERE created_at < ?")
    .bind(idempotencyCutoff)
    .run();
  const demoGrants = await db
    .prepare("DELETE FROM demo_grants WHERE expires_at < ?")
    .bind(demoCutoff)
    .run();
  // A lead is only disposable once every delivery is terminal. Pending,
  // processing or retry-scheduled outbox rows defer deletion so a scheduled
  // repair cannot lose an enquiry that still needs to be delivered.
  const leads = await db
    .prepare(`DELETE FROM leads
      WHERE received_at < ?
        AND NOT EXISTS (
          SELECT 1 FROM outbox
          WHERE outbox.lead_id = leads.id
            AND outbox.status IN ('pending', 'processing', 'retry_scheduled')
        )`)
    .bind(leadCutoff)
    .run();
  const changes = (result: { meta?: { changes?: number } }): number =>
    Number.isFinite(result.meta?.changes) ? (result.meta!.changes as number) : 0;
  return {
    idempotencyPurged: changes(idempotency),
    demoGrantsPurged: changes(demoGrants),
    leadsPurged: changes(leads)
  };
}
