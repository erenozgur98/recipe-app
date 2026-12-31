-- Grocery items the person put on one week's list themselves, on top of what that week's meals need.

CREATE TABLE week_items (
  email TEXT NOT NULL,
  week_id TEXT NOT NULL,
  item TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, week_id, item)
);
