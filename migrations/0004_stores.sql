-- Each person's grocery stores, and which grocery items they pick up at each one.

CREATE TABLE stores (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX stores_by_email ON stores (email, position);

CREATE TABLE item_stores (
  email TEXT NOT NULL,
  store_id TEXT NOT NULL,
  item TEXT NOT NULL,
  PRIMARY KEY (email, store_id, item)
);
