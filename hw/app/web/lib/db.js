import pg from 'pg';
import crypto from 'node:crypto';
import { cfg } from './config.js';

const g = globalThis;
export const pool = g.__pool || (g.__pool = new pg.Pool({ connectionString: cfg.dbUrl, max: 20 }));

export const hashPassword = (pw, salt = crypto.randomBytes(8).toString('hex')) =>
  `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
export const checkPassword = (pw, stored) => {
  const [salt, h] = stored.split(':');
  const x = crypto.scryptSync(pw, salt, 32).toString('hex');
  return x.length === h.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h));
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (username text PRIMARY KEY, pw text NOT NULL, role text NOT NULL, unit text);
CREATE TABLE IF NOT EXISTS items (
  id bigserial PRIMARY KEY, batch_id text NOT NULL, item_no int NOT NULL, name text NOT NULL,
  unit text NOT NULL, submitted_by text NOT NULL, urgent boolean NOT NULL DEFAULT false,
  content bytea NOT NULL, mime text NOT NULL,
  status text NOT NULL DEFAULT 'QUEUED', model_status text, seq int, attempts int NOT NULL DEFAULT 0,
  upstream text, request_id text, raw jsonb, answer jsonb, error text,
  created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz);
CREATE INDEX IF NOT EXISTS items_q ON items (status, urgent, id);
CREATE TABLE IF NOT EXISTS overrides (
  id bigserial PRIMARY KEY, item_id bigint NOT NULL, old_status text NOT NULL, new_status text NOT NULL,
  reason text NOT NULL, by_user text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS upstream_events (id bigserial PRIMARY KEY, upstream text NOT NULL, ok boolean NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS settings (k text PRIMARY KEY, v text NOT NULL);
INSERT INTO settings (k, v) VALUES ('paused','0'), ('consec_urgent','0'), ('seq','0') ON CONFLICT DO NOTHING;
`;

const USERS = [
  ['staff1', 'submitter', 'U1'], ['staff2', 'submitter', 'U2'],
  ['reviewer1', 'reviewer', null], ['admin1', 'admin', null],
];

export function ready() {
  if (!g.__ready) {
    g.__ready = (async () => {
      for (let i = 0; ; i++) {
        try { await pool.query('SELECT 1'); break; } catch (e) { if (i > 60) throw e; await new Promise((r) => setTimeout(r, 1000)); }
      }
      await pool.query('SELECT pg_advisory_lock(1)');
      try {
        await pool.query(SCHEMA);
        if (cfg.password) {
          for (const [u, role, unit] of USERS) {
            await pool.query('INSERT INTO users (username, pw, role, unit) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [u, hashPassword(cfg.password), role, unit]);
          }
        }
      } finally { await pool.query('SELECT pg_advisory_unlock(1)'); }
    })();
  }
  return g.__ready;
}
export async function q(text, params) { await ready(); return pool.query(text, params); }
