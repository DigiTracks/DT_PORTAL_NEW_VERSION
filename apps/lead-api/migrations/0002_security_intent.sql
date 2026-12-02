-- Add the security-review intent to the persisted lead contract.
-- SQLite cannot alter a CHECK constraint in place. Rebuild the parent and
-- every child table in dependency order so the migration is safe even when
-- the runner applies it inside a transaction with foreign keys enabled.

CREATE TABLE leads_with_security (
  id TEXT PRIMARY KEY,
  receipt_id TEXT NOT NULL UNIQUE,
  intent TEXT NOT NULL CHECK (intent IN ('product-enquiry', 'demo', 'consultation', 'migration', 'support', 'partnership', 'learning', 'security')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT,
  product_id TEXT,
  source_origin TEXT NOT NULL,
  page_path TEXT NOT NULL,
  message TEXT NOT NULL,
  consent INTEGER NOT NULL CHECK (consent = 1),
  locale TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received')),
  received_at TEXT NOT NULL
);

INSERT INTO leads_with_security (
  id, receipt_id, intent, name, email, organization, product_id,
  source_origin, page_path, message, consent, locale, status, received_at
)
SELECT
  id, receipt_id, intent, name, email, organization, product_id,
  source_origin, page_path, message, consent, locale, status, received_at
FROM leads;

CREATE TABLE idempotency_keys_with_security (
  key_hash TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  lead_id TEXT NOT NULL UNIQUE REFERENCES leads_with_security(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  receipt_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

INSERT INTO idempotency_keys_with_security (key_hash, fingerprint, lead_id, receipt_id, created_at)
SELECT key_hash, fingerprint, lead_id, receipt_id, created_at FROM idempotency_keys;

CREATE TABLE outbox_with_security (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL REFERENCES leads_with_security(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'webhook')),
  delivery_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'retry_scheduled', 'email_accepted', 'webhook_acknowledged', 'failed', 'dead_letter')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts INTEGER NOT NULL CHECK (max_attempts BETWEEN 1 AND 10),
  next_attempt_at TEXT NOT NULL,
  locked_until TEXT,
  last_error_category TEXT,
  last_http_status INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (lead_id, channel)
);

INSERT INTO outbox_with_security (
  id, lead_id, channel, delivery_id, status, attempt_count, max_attempts,
  next_attempt_at, locked_until, last_error_category, last_http_status, created_at, updated_at
)
SELECT
  id, lead_id, channel, delivery_id, status, attempt_count, max_attempts,
  next_attempt_at, locked_until, last_error_category, last_http_status, created_at, updated_at
FROM outbox;

CREATE TABLE delivery_attempts_with_security (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  outbox_id TEXT NOT NULL REFERENCES outbox_with_security(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'webhook')),
  outcome TEXT NOT NULL CHECK (outcome IN ('accepted', 'retryable', 'permanent', 'dead_letter')),
  http_status INTEGER,
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  error_category TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (outbox_id, attempt_number)
);

INSERT INTO delivery_attempts_with_security (
  id, outbox_id, attempt_number, channel, outcome, http_status, duration_ms, error_category, created_at
)
SELECT id, outbox_id, attempt_number, channel, outcome, http_status, duration_ms, error_category, created_at FROM delivery_attempts;

CREATE TABLE demo_grants_with_security (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  product_id TEXT NOT NULL,
  lead_id TEXT REFERENCES leads_with_security(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  single_use INTEGER NOT NULL DEFAULT 1 CHECK (single_use = 1),
  redeemed_at TEXT,
  revoked_at TEXT,
  revocation_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO demo_grants_with_security (
  id, token_hash, product_id, lead_id, expires_at, single_use, redeemed_at, revoked_at, revocation_reason, created_at, updated_at
)
SELECT id, token_hash, product_id, lead_id, expires_at, single_use, redeemed_at, revoked_at, revocation_reason, created_at, updated_at FROM demo_grants;

DROP TABLE delivery_attempts;
DROP TABLE outbox;
DROP TABLE idempotency_keys;
DROP TABLE demo_grants;
DROP TABLE leads;

ALTER TABLE leads_with_security RENAME TO leads;
ALTER TABLE idempotency_keys_with_security RENAME TO idempotency_keys;
ALTER TABLE outbox_with_security RENAME TO outbox;
ALTER TABLE delivery_attempts_with_security RENAME TO delivery_attempts;
ALTER TABLE demo_grants_with_security RENAME TO demo_grants;

CREATE INDEX outbox_due ON outbox(status, next_attempt_at);
CREATE INDEX outbox_lease ON outbox(status, locked_until);
CREATE INDEX demo_grants_lead ON demo_grants(lead_id);
CREATE INDEX demo_grants_product ON demo_grants(product_id, created_at);
