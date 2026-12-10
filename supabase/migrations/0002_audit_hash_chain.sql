-- TrustVault audit hash chain & append-only hardening
-- Run after 0001_trustvault_schema.sql

-- 1. Add hash columns
ALTER TABLE public.audit_log
  ADD COLUMN IF NOT EXISTS prev_hash bytea,
  ADD COLUMN IF NOT EXISTS curr_hash bytea NOT NULL DEFAULT decode('00', 'hex');

-- 2. Extend action enum to include signup
ALTER TABLE public.audit_log
  DROP CONSTRAINT IF EXISTS audit_log_action_check,
  ADD CONSTRAINT audit_log_action_check
    CHECK (action IN ('login','signup','upload','share','revoke','view','download','delete','access'));

-- 3. Disable ALL append-only triggers (old + new) so backfill UPDATE can proceed
DROP TRIGGER IF EXISTS trg_audit_log_no_update ON public.audit_log;
DROP TRIGGER IF EXISTS trg_audit_log_no_delete ON public.audit_log;
DROP TRIGGER IF EXISTS trg_audit_log_guard_row ON public.audit_log;
DROP TRIGGER IF EXISTS trg_audit_log_guard_truncate ON public.audit_log;
DROP TRIGGER IF EXISTS trg_audit_log_hash_chain ON public.audit_log;
DROP TRIGGER IF EXISTS trg_audit_log_advance_head ON public.audit_log;

-- 4. Backfill hash chain using RECURSIVE CTE (sequential, deterministic)
WITH RECURSIVE numbered AS (
  SELECT
    id,
    created_at,
    actor_id,
    actor_email,
    action,
    document_id,
    document_name,
    result,
    metadata,
    row_number() OVER (ORDER BY created_at, id) AS rn
  FROM public.audit_log
),
chain AS (
  -- Base case: first row
  SELECT
    id,
    created_at,
    actor_id,
    actor_email,
    action,
    document_id,
    document_name,
    result,
    metadata,
    decode('00', 'hex') AS prev_hash,
    digest(
      concat_ws('|',
        id, created_at, actor_id, actor_email, action,
        document_id, document_name, result, metadata,
        encode(decode('00', 'hex'), 'hex')
      ),
      'sha256'
    ) AS curr_hash,
    rn
  FROM numbered
  WHERE rn = 1

  UNION ALL

  -- Recursive case: each row links to previous computed hash
  SELECT
    n.id,
    n.created_at,
    n.actor_id,
    n.actor_email,
    n.action,
    n.document_id,
    n.document_name,
    n.result,
    n.metadata,
    c.curr_hash AS prev_hash,
    digest(
      concat_ws('|',
        n.id, n.created_at, n.actor_id, n.actor_email, n.action,
        n.document_id, n.document_name, n.result, n.metadata,
        encode(c.curr_hash, 'hex')
      ),
      'sha256'
    ) AS curr_hash,
    n.rn
  FROM numbered n
  JOIN chain c ON n.rn = c.rn + 1
)
UPDATE public.audit_log a
SET
  prev_hash = c.prev_hash,
  curr_hash = c.curr_hash
FROM chain c
WHERE a.id = c.id;

-- 5. NOW create mutation guards (AFTER backfill completes)
-- Mutation guard for UPDATE & DELETE (FOR EACH ROW)
CREATE OR REPLACE FUNCTION public.audit_log_guard_row()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'audit_log is append-only; UPDATE not permitted';
  ELSIF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'audit_log is append-only; DELETE not permitted';
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_audit_log_guard_row
  BEFORE UPDATE OR DELETE ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_guard_row();

-- 6. Mutation guard for TRUNCATE (FOR EACH STATEMENT)
CREATE OR REPLACE FUNCTION public.audit_log_guard_truncate()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only; TRUNCATE not permitted';
END $$;

CREATE TRIGGER trg_audit_log_guard_truncate
  BEFORE TRUNCATE ON public.audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION public.audit_log_guard_truncate();

-- 7. Dedicated chain-head table for reliable concurrency-safe lookups
CREATE TABLE IF NOT EXISTS public.audit_chain_head (
  chain_id int PRIMARY KEY DEFAULT 1,
  head_hash bytea NOT NULL DEFAULT decode('00', 'hex'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Initialize chain head with current tip after backfill
INSERT INTO public.audit_chain_head (chain_id, head_hash, updated_at)
SELECT 1, curr_hash, now()
FROM public.audit_log
WHERE curr_hash != decode('00', 'hex')
ORDER BY created_at DESC, id DESC
LIMIT 1
ON CONFLICT (chain_id) DO UPDATE SET
  head_hash = EXCLUDED.head_hash,
  updated_at = EXCLUDED.updated_at;

-- 8. Hash-chain INSERT trigger using chain-head table + advisory lock
CREATE OR REPLACE FUNCTION public.audit_log_hash_chain()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_prev bytea;
  v_lock_id BIGINT := 1234567890;
BEGIN
  PERFORM pg_advisory_xact_lock(v_lock_id);

  -- Read chain head (serialized by advisory lock)
  SELECT head_hash INTO v_prev
  FROM public.audit_chain_head
  WHERE chain_id = 1;

  NEW.prev_hash := COALESCE(v_prev, decode('00', 'hex'));
  NEW.curr_hash := digest(
    concat_ws('|',
      NEW.id, NEW.created_at, NEW.actor_id, NEW.actor_email, NEW.action,
      NEW.document_id, NEW.document_name, NEW.result, NEW.metadata,
      encode(COALESCE(v_prev, decode('00', 'hex')), 'hex')
    ),
    'sha256'
  );

  RETURN NEW;
END $$;

CREATE TRIGGER trg_audit_log_hash_chain
  BEFORE INSERT ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_hash_chain();

-- 9. AFTER INSERT trigger to advance chain head atomically
CREATE OR REPLACE FUNCTION public.audit_log_advance_head()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.audit_chain_head
  SET head_hash = NEW.curr_hash,
      updated_at = now()
  WHERE chain_id = 1;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_audit_log_advance_head
  AFTER INSERT ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION public.audit_log_advance_head();

-- 10. Ensure service_role cannot TRUNCATE (defense in depth)
REVOKE TRUNCATE ON public.audit_log FROM service_role;
REVOKE TRUNCATE ON public.audit_chain_head FROM service_role;