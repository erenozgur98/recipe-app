-- Grocery items each person adds themselves, and per-store settings: show headings or not, and the item order.

CREATE TABLE grocery_items (
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, name)
);

ALTER TABLE stores ADD COLUMN show_categories INTEGER NOT NULL DEFAULT 1;

-- JSON list of item names, in the order they're picked up at this store.
ALTER TABLE stores ADD COLUMN item_order TEXT NOT NULL DEFAULT '[]';
