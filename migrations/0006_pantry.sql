-- What each person has at home. An item with no row isn't tracked yet.
-- status: 'have', 'low' or 'out'. staple: 1 for things like salt and oil that are usually there.

CREATE TABLE pantry (
  email TEXT NOT NULL,
  item TEXT NOT NULL,
  status TEXT NOT NULL,
  staple INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, item)
);
