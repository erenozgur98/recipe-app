-- Each person's data is keyed by the email they sign in with through Cloudflare Access.

CREATE TABLE week_plan (
  email TEXT NOT NULL,
  day TEXT NOT NULL,
  slot TEXT NOT NULL,
  meal_number INTEGER NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, day, slot)
);

CREATE TABLE grocery_checked (
  email TEXT NOT NULL,
  item TEXT NOT NULL,
  checked_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, item)
);
