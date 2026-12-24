-- Several weeks per person, several meals per slot with a people count, and grocery checkmarks per week.
-- Existing picks and checkmarks move into a "Week 1" for each person.

CREATE TABLE weeks (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX weeks_by_email ON weeks (email, position);

CREATE TABLE slot_meals (
  email TEXT NOT NULL,
  week_id TEXT NOT NULL,
  day TEXT NOT NULL,
  slot TEXT NOT NULL,
  position INTEGER NOT NULL,
  meal_number INTEGER NOT NULL,
  people INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (email, week_id, day, slot, position)
);

CREATE TABLE week_checked (
  email TEXT NOT NULL,
  week_id TEXT NOT NULL,
  item TEXT NOT NULL,
  checked_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, week_id, item)
);

INSERT INTO weeks (id, email, name, position)
SELECT lower(hex(randomblob(16))), email, 'Week 1', 0
FROM (SELECT email FROM week_plan UNION SELECT email FROM grocery_checked);

INSERT INTO slot_meals (email, week_id, day, slot, position, meal_number, people)
SELECT p.email, w.id, p.day, p.slot, 0, p.meal_number, 1
FROM week_plan p
JOIN weeks w ON w.email = p.email;

INSERT INTO week_checked (email, week_id, item, checked_at)
SELECT g.email, w.id, g.item, g.checked_at
FROM grocery_checked g
JOIN weeks w ON w.email = g.email;

DROP TABLE week_plan;
DROP TABLE grocery_checked;
