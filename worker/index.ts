// Serves the React app from ./build and a small API for each person's weeks, meal picks, grocery checkmarks,
// own recipes, grocery stores, own grocery items and pantry.
import { AuthEnv, checkAccess } from './auth';
import { DAYS, PLANNER_SLOTS } from '../src/data/meals';
import {
  MAX_WEEKS,
  MAX_WEEK_ITEMS,
  SavedWeek,
  cleanChecked,
  cleanPicks,
  cleanSlotMeals,
  cleanWeekName,
  cleanWeekSlots,
  isDay,
  isGroceryItemName,
  isPlannerSlot,
  isWeekId,
  slotKey,
} from '../src/data/plan';
import {
  FIRST_USER_RECIPE_NUMBER,
  MAX_USER_RECIPES,
  UserRecipe,
  cleanStoredRecipes,
  cleanUserRecipe,
  getCustomGroceryItems,
  makeMealLookup,
} from '../src/data/userRecipes';
import { MAX_STORES, Store, cleanStoreName, cleanStores, isStoreId } from '../src/data/stores';
import { MAX_OWN_ITEMS, OwnGroceryItem, cleanOwnItem, cleanOwnItems, mergeExtraItems } from '../src/data/groceryItems';
import { MAX_PANTRY_CHANGES, PantryEntry, cleanPantryEntries } from '../src/data/pantry';

interface Env extends AuthEnv {
  ASSETS: Fetcher;
  DB: D1Database;
}

interface StateResponse {
  email: string;
  weeks: SavedWeek[];
  recipes: UserRecipe[];
  stores: Store[];
  groceryItems: OwnGroceryItem[];
  pantry: PantryEntry[];
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const ok = () => json({ ok: true });

const readJson = async (request: Request): Promise<Record<string, unknown>> => {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, 'Body must be JSON');
  }
};

// Everyone has at least one week. A single statement, so two devices loading at once can't both add one.
const ensureFirstWeek = (env: Env, email: string) =>
  env.DB.prepare(
    `INSERT INTO weeks (id, email, name, position)
     SELECT ?1, ?2, 'Week 1', 0
     WHERE NOT EXISTS (SELECT 1 FROM weeks WHERE email = ?2)`
  )
    .bind(crypto.randomUUID(), email)
    .run();

const requireWeek = async (env: Env, email: string, weekId: string): Promise<void> => {
  const found = await env.DB.prepare('SELECT 1 AS found FROM weeks WHERE id = ?1 AND email = ?2')
    .bind(weekId, email)
    .first<number>('found');
  if (!found) throw new HttpError(404, 'Unknown week');
};

const recipesQuery = (env: Env, email: string) =>
  env.DB.prepare('SELECT number, data FROM user_recipes WHERE email = ?1 ORDER BY number').bind(email);

const parseRecipeRows = (rows: Record<string, unknown>[]): UserRecipe[] =>
  cleanStoredRecipes(
    rows.map((row) => {
      try {
        return { ...JSON.parse(String(row.data)), number: row.number };
      } catch {
        return null;
      }
    })
  );

/** This person's own recipes, plus a meal lookup and their new grocery items, for checking requests. */
const loadUserRecipes = async (env: Env, email: string) => {
  const { results } = await recipesQuery(env, email).all<Record<string, unknown>>();
  const recipes = parseRecipeRows(results);
  return { recipes, lookup: makeMealLookup(recipes), customItems: getCustomGroceryItems(recipes) };
};

const ownItemsQuery = (env: Env, email: string) =>
  env.DB.prepare('SELECT name, category FROM grocery_items WHERE email = ?1 ORDER BY name').bind(email);

/** Every grocery item name this person can use beyond the built-in list: from their recipes and the ones they added. */
const loadExtraItems = async (env: Env, email: string) => {
  const [recipeRows, itemRows] = await env.DB.batch<Record<string, unknown>>([
    recipesQuery(env, email),
    ownItemsQuery(env, email),
  ]);
  return mergeExtraItems(getCustomGroceryItems(parseRecipeRows(recipeRows.results)), cleanOwnItems(itemRows.results));
};

const parseOrder = (value: unknown): unknown => {
  try {
    return JSON.parse(String(value));
  } catch {
    return [];
  }
};

const getState = async (env: Env, email: string): Promise<StateResponse> => {
  await ensureFirstWeek(env, email);

  const [
    weekRows,
    slotRows,
    checkedRows,
    recipeRows,
    storeRows,
    storeItemRows,
    ownItemRows,
    pantryRows,
    weekItemRows,
  ] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare('SELECT id, name FROM weeks WHERE email = ?1 ORDER BY position, created_at').bind(email),
    env.DB.prepare(
      'SELECT week_id, day, slot, meal_number, people FROM slot_meals WHERE email = ?1 ORDER BY position'
    ).bind(email),
    env.DB.prepare('SELECT week_id, item FROM week_checked WHERE email = ?1 ORDER BY item').bind(email),
    recipesQuery(env, email),
    env.DB.prepare(
      'SELECT id, name, show_categories, item_order FROM stores WHERE email = ?1 ORDER BY position, created_at'
    ).bind(email),
    env.DB.prepare('SELECT store_id, item FROM item_stores WHERE email = ?1 ORDER BY item').bind(email),
    ownItemsQuery(env, email),
    env.DB.prepare('SELECT item, status, staple FROM pantry WHERE email = ?1 ORDER BY item').bind(email),
    env.DB.prepare('SELECT week_id, item FROM week_items WHERE email = ?1 ORDER BY created_at, item').bind(email),
  ]);

  const recipes = parseRecipeRows(recipeRows.results);
  const lookup = makeMealLookup(recipes);
  const groceryItems = cleanOwnItems(ownItemRows.results);
  const customItems = mergeExtraItems(getCustomGroceryItems(recipes), groceryItems);

  const rawSlots = new Map<string, Record<string, unknown[]>>();
  slotRows.results.forEach((row) => {
    const weekSlots = rawSlots.get(String(row.week_id)) ?? {};
    const key = `${row.day}-${row.slot}`;
    weekSlots[key] = [...(weekSlots[key] ?? []), { mealNumber: row.meal_number, people: row.people }];
    rawSlots.set(String(row.week_id), weekSlots);
  });

  // Week id → item names, for checkmarks and for items added to a week by hand.
  const groupByWeek = (rows: Record<string, unknown>[]) => {
    const byWeek = new Map<string, unknown[]>();
    rows.forEach((row) => {
      const items = byWeek.get(String(row.week_id)) ?? [];
      items.push(row.item);
      byWeek.set(String(row.week_id), items);
    });
    return byWeek;
  };
  const rawChecked = groupByWeek(checkedRows.results);
  const rawWeekItems = groupByWeek(weekItemRows.results);

  // Meals or items that were later removed from the code are left out.
  const weeks = weekRows.results.map((row) => {
    const id = String(row.id);
    return {
      id,
      name: String(row.name),
      slots: cleanWeekSlots(rawSlots.get(id), lookup),
      checked: cleanChecked(rawChecked.get(id), customItems),
      items: cleanChecked(rawWeekItems.get(id), customItems),
    };
  });

  const rawStoreItems = new Map<string, unknown[]>();
  storeItemRows.results.forEach((row) => {
    const items = rawStoreItems.get(String(row.store_id)) ?? [];
    items.push(row.item);
    rawStoreItems.set(String(row.store_id), items);
  });

  const stores = cleanStores(
    storeRows.results.map((row) => ({
      id: row.id,
      name: row.name,
      items: rawStoreItems.get(String(row.id)),
      showCategories: row.show_categories !== 0,
      order: parseOrder(row.item_order),
    })),
    customItems
  );

  const pantry = cleanPantryEntries(pantryRows.results, customItems);

  return { email, weeks, recipes, stores, groceryItems, pantry };
};

// PUT /api/pantry  { entries: [{ item, status, staple }] }  adds or changes several items at once
const handlePantryUpdate = async (request: Request, env: Env, email: string): Promise<Response> => {
  const { entries } = await readJson(request);
  if (!Array.isArray(entries)) throw new HttpError(400, 'entries must be a list');
  if (entries.length > MAX_PANTRY_CHANGES) throw new HttpError(400, 'Too many changes at once');
  const cleaned = cleanPantryEntries(entries, await loadExtraItems(env, email));
  if (cleaned.length === 0) return ok();

  // One statement for every entry, to stay within the free plan's per-request query limit.
  await env.DB.prepare(
    `INSERT INTO pantry (email, item, status, staple)
     SELECT ?1, json_extract(value, '$.item'), json_extract(value, '$.status'), json_extract(value, '$.staple')
     FROM json_each(?2) WHERE true
     ON CONFLICT (email, item) DO UPDATE SET
       status = excluded.status, staple = excluded.staple, updated_at = datetime('now')`
  )
    .bind(email, JSON.stringify(cleaned.map((entry) => ({ ...entry, staple: entry.staple ? 1 : 0 }))))
    .run();
  return ok();
};

// POST /api/grocery-items  { name, category }  →  { name }
// Adding a name that's already there just changes its heading.
const handleOwnItemCreate = async (request: Request, env: Env, email: string): Promise<Response> => {
  const cleaned = cleanOwnItem(await readJson(request));
  if ('error' in cleaned) throw new HttpError(400, cleaned.error);
  const { customItems } = await loadUserRecipes(env, email);
  if (customItems.has(cleaned.item.name)) throw new HttpError(400, `"${cleaned.item.name}" is already on the list`);

  const count = await env.DB.prepare('SELECT COUNT(*) AS total FROM grocery_items WHERE email = ?1')
    .bind(email)
    .first<number>('total');
  if ((count ?? 0) >= MAX_OWN_ITEMS) throw new HttpError(400, `You can add up to ${MAX_OWN_ITEMS} items`);

  await env.DB.prepare(
    `INSERT INTO grocery_items (email, name, category) VALUES (?1, ?2, ?3)
     ON CONFLICT (email, name) DO UPDATE SET category = excluded.category`
  )
    .bind(email, cleaned.item.name, cleaned.item.category)
    .run();
  return json({ name: cleaned.item.name });
};

const requireStore = async (env: Env, email: string, storeId: string): Promise<void> => {
  const found = await env.DB.prepare('SELECT 1 AS found FROM stores WHERE id = ?1 AND email = ?2')
    .bind(storeId, email)
    .first<number>('found');
  if (!found) throw new HttpError(404, 'Unknown store');
};

const handleStores = async (request: Request, env: Env, email: string, parts: string[]): Promise<Response> => {
  const { method } = request;
  const [, storeId, child, item, ...extra] = parts;

  // POST /api/stores  { id, name }
  if (parts.length === 1 && method === 'POST') {
    const body = await readJson(request);
    const name = cleanStoreName(body.name);
    if (!isStoreId(body.id) || !name) throw new HttpError(400, 'Store needs an id and a name');

    const count = await env.DB.prepare('SELECT COUNT(*) AS total FROM stores WHERE email = ?1')
      .bind(email)
      .first<number>('total');
    if ((count ?? 0) >= MAX_STORES) throw new HttpError(400, `You can have up to ${MAX_STORES} stores`);

    await env.DB.prepare(
      `INSERT INTO stores (id, email, name, position)
       SELECT ?1, ?2, ?3, COALESCE(MAX(position), -1) + 1 FROM stores WHERE email = ?2
       ON CONFLICT (id) DO NOTHING`
    )
      .bind(body.id, email, name)
      .run();
    return ok();
  }

  if (!isStoreId(storeId)) throw new HttpError(404, 'Unknown store');

  // PATCH /api/stores/:id  { name?, showCategories?, order? }  changes only the fields sent
  // DELETE /api/stores/:id  also forgets which items were picked up there
  if (parts.length === 2) {
    if (method === 'PATCH') {
      const body = await readJson(request);
      const sets: string[] = [];
      const values: unknown[] = [];

      if ('name' in body) {
        const name = cleanStoreName(body.name);
        if (!name) throw new HttpError(400, 'Store needs a name');
        sets.push('name = ?');
        values.push(name);
      }
      if ('showCategories' in body) {
        if (typeof body.showCategories !== 'boolean') throw new HttpError(400, 'showCategories must be true or false');
        sets.push('show_categories = ?');
        values.push(body.showCategories ? 1 : 0);
      }
      if ('order' in body) {
        if (!Array.isArray(body.order)) throw new HttpError(400, 'order must be a list of item names');
        const extraItems = await loadExtraItems(env, email);
        sets.push('item_order = ?');
        values.push(JSON.stringify(cleanChecked(body.order, extraItems)));
      }
      if (sets.length === 0) throw new HttpError(400, 'Nothing to change');

      await env.DB.prepare(`UPDATE stores SET ${sets.join(', ')} WHERE id = ? AND email = ?`)
        .bind(...values, storeId, email)
        .run();
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM item_stores WHERE email = ?1 AND store_id = ?2').bind(email, storeId),
        env.DB.prepare('DELETE FROM stores WHERE email = ?1 AND id = ?2').bind(email, storeId),
      ]);
      return ok();
    }
  }

  // PUT /api/stores/:id/items/:item
  // DELETE /api/stores/:id/items/:item
  if (child === 'items' && item !== undefined && extra.length === 0) {
    if (method === 'PUT') {
      await requireStore(env, email, storeId);
      const extraItems = await loadExtraItems(env, email);
      if (!isGroceryItemName(item, extraItems)) throw new HttpError(404, 'Unknown grocery item');
      await env.DB.prepare('INSERT OR IGNORE INTO item_stores (email, store_id, item) VALUES (?1, ?2, ?3)')
        .bind(email, storeId, item)
        .run();
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM item_stores WHERE email = ?1 AND store_id = ?2 AND item = ?3')
        .bind(email, storeId, item)
        .run();
      return ok();
    }
  }

  throw new HttpError(404, 'Not found');
};

// POST /api/recipes  { recipe }  →  { number }
const handleRecipeCreate = async (request: Request, env: Env, email: string): Promise<Response> => {
  const cleaned = cleanUserRecipe((await readJson(request)).recipe);
  if ('error' in cleaned) throw new HttpError(400, cleaned.error);

  const count = await env.DB.prepare('SELECT COUNT(*) AS total FROM user_recipes WHERE email = ?1')
    .bind(email)
    .first<number>('total');
  if ((count ?? 0) >= MAX_USER_RECIPES) throw new HttpError(400, `You can have up to ${MAX_USER_RECIPES} recipes`);

  const number = await env.DB.prepare(
    `INSERT INTO user_recipes (email, number, data)
     SELECT ?1, COALESCE(MAX(number), ?3 - 1) + 1, ?2 FROM user_recipes WHERE email = ?1
     RETURNING number`
  )
    .bind(email, JSON.stringify(cleaned.recipe), FIRST_USER_RECIPE_NUMBER)
    .first<number>('number');

  return json({ number });
};

const parseRecipeNumber = (value: string | undefined): number => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < FIRST_USER_RECIPE_NUMBER) throw new HttpError(404, 'Unknown recipe');
  return number;
};

const handleWeekCreate = async (request: Request, env: Env, email: string): Promise<Response> => {
  const body = await readJson(request);
  const { id, copyFrom } = body;
  const name = cleanWeekName(body.name);
  if (!isWeekId(id) || !name) throw new HttpError(400, 'Week needs an id and a name');

  const count = await env.DB.prepare('SELECT COUNT(*) AS total FROM weeks WHERE email = ?1')
    .bind(email)
    .first<number>('total');
  if ((count ?? 0) >= MAX_WEEKS) throw new HttpError(400, `You can have up to ${MAX_WEEKS} weeks`);

  if (copyFrom !== undefined) {
    if (!isWeekId(copyFrom)) throw new HttpError(400, 'Bad week to copy');
    await requireWeek(env, email, copyFrom);
  }

  const created = await env.DB.prepare(
    `INSERT INTO weeks (id, email, name, position)
     SELECT ?1, ?2, ?3, COALESCE(MAX(position), -1) + 1 FROM weeks WHERE email = ?2
     ON CONFLICT (id) DO NOTHING`
  )
    .bind(id, email, name)
    .run();

  // Duplicate copies the meals and the items added by hand, not the grocery checkmarks.
  // Skipped if this was a retry of a week already made.
  if (copyFrom !== undefined && created.meta.changes > 0) {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT OR IGNORE INTO slot_meals (email, week_id, day, slot, position, meal_number, people)
         SELECT email, ?3, day, slot, position, meal_number, people
         FROM slot_meals WHERE email = ?1 AND week_id = ?2`
      ).bind(email, copyFrom, id),
      env.DB.prepare(
        `INSERT OR IGNORE INTO week_items (email, week_id, item)
         SELECT email, ?3, item FROM week_items WHERE email = ?1 AND week_id = ?2`
      ).bind(email, copyFrom, id),
    ]);
  }

  return ok();
};

const handleImport = async (request: Request, env: Env, email: string): Promise<Response> => {
  const body = await readJson(request);
  const picks = cleanPicks(body.week);
  const checked = cleanChecked(body.checked);

  await ensureFirstWeek(env, email);
  const existing = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM slot_meals WHERE email = ?1)
          + (SELECT COUNT(*) FROM week_checked WHERE email = ?1) AS total`
  )
    .bind(email)
    .first<number>('total');

  if (!existing) {
    const firstWeekId = await env.DB.prepare(
      'SELECT id FROM weeks WHERE email = ?1 ORDER BY position, created_at LIMIT 1'
    )
      .bind(email)
      .first<string>('id');

    const slotRows = DAYS.flatMap((day) =>
      PLANNER_SLOTS.flatMap((slot) => {
        const mealNumber = picks[slotKey(day, slot)];
        return mealNumber === undefined ? [] : [{ day, slot, mealNumber }];
      })
    );

    // One statement per table keeps this within the free plan's per-request query limit.
    await env.DB.batch([
      env.DB.prepare(
        `INSERT OR IGNORE INTO slot_meals (email, week_id, day, slot, position, meal_number, people)
         SELECT ?1, ?2, json_extract(value, '$.day'), json_extract(value, '$.slot'), 0,
                json_extract(value, '$.mealNumber'), 1
         FROM json_each(?3)`
      ).bind(email, firstWeekId, JSON.stringify(slotRows)),
      env.DB.prepare(
        'INSERT OR IGNORE INTO week_checked (email, week_id, item) SELECT ?1, ?2, value FROM json_each(?3)'
      ).bind(email, firstWeekId, JSON.stringify(checked)),
    ]);
  }

  return json({ imported: !existing, state: await getState(env, email) });
};

const handleApi = async (request: Request, env: Env, email: string, parts: string[]): Promise<Response> => {
  const { method } = request;
  const [resource, weekId, child, ...rest] = parts;

  // GET /api/state
  if (resource === 'state' && parts.length === 1 && method === 'GET') {
    return json(await getState(env, email));
  }

  // POST /api/import  { week, checked }
  // One-time upload of data saved in the browser. Only runs if this account has no picks or checkmarks yet.
  if (resource === 'import' && parts.length === 1 && method === 'POST') {
    return handleImport(request, env, email);
  }

  if (resource === 'recipes') {
    // POST /api/recipes  { recipe }
    if (parts.length === 1 && method === 'POST') {
      return handleRecipeCreate(request, env, email);
    }

    if (parts.length === 2) {
      const number = parseRecipeNumber(parts[1]);

      // PUT /api/recipes/:number  { recipe }
      if (method === 'PUT') {
        const cleaned = cleanUserRecipe((await readJson(request)).recipe);
        if ('error' in cleaned) throw new HttpError(400, cleaned.error);
        const result = await env.DB.prepare(
          `UPDATE user_recipes SET data = ?1, updated_at = datetime('now') WHERE email = ?2 AND number = ?3`
        )
          .bind(JSON.stringify(cleaned.recipe), email, number)
          .run();
        if (result.meta.changes === 0) throw new HttpError(404, 'Unknown recipe');
        return ok();
      }

      // DELETE /api/recipes/:number  also takes it out of every week
      if (method === 'DELETE') {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM slot_meals WHERE email = ?1 AND meal_number = ?2').bind(email, number),
          env.DB.prepare('DELETE FROM user_recipes WHERE email = ?1 AND number = ?2').bind(email, number),
        ]);
        return ok();
      }
    }

    throw new HttpError(404, 'Not found');
  }

  if (resource === 'stores') return handleStores(request, env, email, parts);

  if (resource === 'pantry' && parts.length === 1 && method === 'PUT') return handlePantryUpdate(request, env, email);

  if (resource === 'grocery-items') {
    // POST /api/grocery-items  { name, category }
    if (parts.length === 1 && method === 'POST') return handleOwnItemCreate(request, env, email);

    // DELETE /api/grocery-items/:name
    // Checkmarks and store marks for it stay saved but stop showing, unless a recipe still uses the name.
    if (parts.length === 2 && method === 'DELETE') {
      await env.DB.prepare('DELETE FROM grocery_items WHERE email = ?1 AND name = ?2').bind(email, parts[1]).run();
      return ok();
    }

    throw new HttpError(404, 'Not found');
  }

  if (resource !== 'weeks') throw new HttpError(404, 'Not found');

  // POST /api/weeks  { id, name, copyFrom? }
  if (parts.length === 1 && method === 'POST') {
    return handleWeekCreate(request, env, email);
  }

  if (!isWeekId(weekId)) throw new HttpError(404, 'Unknown week');

  // PATCH /api/weeks/:id  { name }
  // DELETE /api/weeks/:id
  if (parts.length === 2) {
    if (method === 'PATCH') {
      const name = cleanWeekName((await readJson(request)).name);
      if (!name) throw new HttpError(400, 'Week needs a name');
      await env.DB.prepare('UPDATE weeks SET name = ?1 WHERE id = ?2 AND email = ?3').bind(name, weekId, email).run();
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM slot_meals WHERE email = ?1 AND week_id = ?2').bind(email, weekId),
        env.DB.prepare('DELETE FROM week_checked WHERE email = ?1 AND week_id = ?2').bind(email, weekId),
        env.DB.prepare('DELETE FROM week_items WHERE email = ?1 AND week_id = ?2').bind(email, weekId),
        env.DB.prepare('DELETE FROM weeks WHERE email = ?1 AND id = ?2').bind(email, weekId),
      ]);
      return ok();
    }
  }

  await requireWeek(env, email, weekId);

  // PUT /api/weeks/:id/slots/:day/:slot  { meals: [{ mealNumber, people }] }
  // Replaces everything in the slot. An empty list clears it.
  if (child === 'slots' && rest.length === 2 && method === 'PUT') {
    const [day, slot] = rest;
    if (!isDay(day) || !isPlannerSlot(slot)) throw new HttpError(404, 'Unknown day or slot');
    const { lookup } = await loadUserRecipes(env, email);
    const meals = cleanSlotMeals((await readJson(request)).meals, lookup);

    await env.DB.batch([
      env.DB.prepare('DELETE FROM slot_meals WHERE email = ?1 AND week_id = ?2 AND day = ?3 AND slot = ?4').bind(
        email,
        weekId,
        day,
        slot
      ),
      env.DB.prepare(
        `INSERT INTO slot_meals (email, week_id, day, slot, position, meal_number, people)
         SELECT ?1, ?2, ?3, ?4, key, json_extract(value, '$.mealNumber'), json_extract(value, '$.people')
         FROM json_each(?5)`
      ).bind(email, weekId, day, slot, JSON.stringify(meals)),
    ]);
    return ok();
  }

  // POST /api/weeks/:id/grocery  { items: [...] }  checks several items
  // DELETE /api/weeks/:id/grocery  clears every checkmark for the week
  if (child === 'grocery' && rest.length === 0) {
    if (method === 'POST') {
      const extraItems = await loadExtraItems(env, email);
      const items = cleanChecked((await readJson(request)).items, extraItems);
      if (items.length > 0) {
        await env.DB.prepare(
          'INSERT OR IGNORE INTO week_checked (email, week_id, item) SELECT ?1, ?2, value FROM json_each(?3)'
        )
          .bind(email, weekId, JSON.stringify(items))
          .run();
      }
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM week_checked WHERE email = ?1 AND week_id = ?2').bind(email, weekId).run();
      return ok();
    }
  }

  // PUT /api/weeks/:id/items/:item     puts an item on this week's list by hand
  // DELETE /api/weeks/:id/items/:item  takes it off again
  if (child === 'items' && rest.length === 1) {
    const [item] = rest;
    const extraItems = await loadExtraItems(env, email);
    if (!isGroceryItemName(item, extraItems)) throw new HttpError(404, 'Unknown grocery item');

    if (method === 'PUT') {
      // Only adds while the week has room, all in one statement.
      await env.DB.prepare(
        `INSERT OR IGNORE INTO week_items (email, week_id, item)
         SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM week_items WHERE email = ?1 AND week_id = ?2) < ?4`
      )
        .bind(email, weekId, item, MAX_WEEK_ITEMS)
        .run();
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM week_items WHERE email = ?1 AND week_id = ?2 AND item = ?3')
        .bind(email, weekId, item)
        .run();
      return ok();
    }
  }

  // PUT /api/weeks/:id/grocery/:item
  // DELETE /api/weeks/:id/grocery/:item
  if (child === 'grocery' && rest.length === 1) {
    const [item] = rest;
    const extraItems = await loadExtraItems(env, email);
    if (!isGroceryItemName(item, extraItems)) throw new HttpError(404, 'Unknown grocery item');

    if (method === 'PUT') {
      await env.DB.prepare('INSERT OR IGNORE INTO week_checked (email, week_id, item) VALUES (?1, ?2, ?3)')
        .bind(email, weekId, item)
        .run();
      return ok();
    }

    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM week_checked WHERE email = ?1 AND week_id = ?2 AND item = ?3')
        .bind(email, weekId, item)
        .run();
      return ok();
    }
  }

  throw new HttpError(404, 'Not found');
};

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const access = await checkAccess(request, env);
    if ('reason' in access) {
      // The reason only goes to the Worker logs (see them with `npx wrangler tail`), not to the browser.
      console.warn(`Access check failed: ${access.reason}`);
      return json({ error: 'Not signed in' }, 401);
    }
    const { email } = access;

    try {
      const parts = url.pathname.split('/').filter(Boolean).slice(1).map(decodeURIComponent);
      return await handleApi(request, env, email, parts);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      if (error instanceof URIError) return json({ error: 'Bad path' }, 400);
      console.error(error);
      return json({ error: 'Server error' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
