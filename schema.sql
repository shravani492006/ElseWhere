-- ELSEWHERE Relational Database Schema (SQLite)
-- Defines the destinations table with strict NOT NULL and CHECK constraints.

CREATE TABLE IF NOT EXISTS destinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 100),
  state TEXT NOT NULL CHECK (length(trim(state)) BETWEEN 2 AND 60),
  category TEXT NOT NULL CHECK (category IN ('Ancient Engineering', 'Living Traditions', 'Forgotten Kingdoms')),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 4 AND 140),
  inquiry TEXT NOT NULL CHECK (length(trim(inquiry)) BETWEEN 10 AND 500),
  archaeological_clue TEXT NOT NULL CHECK (length(trim(archaeological_clue)) BETWEEN 10 AND 1000),
  best_season TEXT NOT NULL CHECK (length(trim(best_season)) BETWEEN 3 AND 120),
  primary_source TEXT NOT NULL CHECK (length(trim(primary_source)) BETWEEN 3 AND 200),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

