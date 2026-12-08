-- ELSEWHERE Capstone PostgreSQL Schema (Level 4)
-- Auto-executed on server startup so cloud deployment requires zero manual SQL steps.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fieldbook_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  destination_name TEXT NOT NULL,
  state TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Ancient Engineering', 'Living Traditions', 'Forgotten Kingdoms')),
  visit_status TEXT NOT NULL DEFAULT 'Want to Visit' CHECK (visit_status IN ('Want to Visit', 'Researched', 'Visited')),
  inquiry TEXT NOT NULL,
  personal_notes TEXT,
  best_season TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fieldbook_user_id ON fieldbook_entries(user_id);
