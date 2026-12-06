-- Anonymous wait-time reports. No names, contact details, TINs, reference
-- numbers or free text are stored: only fixed choices and dates.
CREATE TABLE wait_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- SHA-256 of a random token kept only on the reporter's device, so only
  -- they can finish their own report.
  token_hash TEXT NOT NULL,
  agency TEXT NOT NULL CHECK (agency IN ('LGU', 'BIR', 'BFP')),
  place TEXT NOT NULL,
  service TEXT NOT NULL,
  complexity TEXT NOT NULL CHECK (complexity IN ('SIMPLE', 'COMPLEX', 'HIGHLY_TECHNICAL')),
  submitted_on DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'released', 'denied')),
  released_on DATE,
  restarts INTEGER NOT NULL DEFAULT 0,
  -- Set when a receiving stamp was checked (phase 2).
  confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  consent_version TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX wait_reports_office ON wait_reports (agency, place, service);
CREATE INDEX wait_reports_submitted ON wait_reports (submitted_on);

-- Daily per-visitor limit. ip_hash is a salted hash that changes every day,
-- and rows older than two days are deleted.
CREATE TABLE wait_report_limits (
  ip_hash TEXT NOT NULL,
  day DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, day)
);
