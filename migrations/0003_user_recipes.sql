-- Recipes people make in the app. `data` is the recipe as JSON (see src/data/userRecipes.ts).
-- Numbers start at 1001 for each person, so they never clash with the built-in recipes.

CREATE TABLE user_recipes (
  email TEXT NOT NULL,
  number INTEGER NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, number)
);
