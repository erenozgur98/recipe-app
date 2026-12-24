// Shared by the app and the Worker: grocery items a person adds to their own list.
import { GROCERY_CATEGORIES, GroceryCategory } from './grocery';
import { findListedName } from './userRecipes';

export interface OwnGroceryItem {
  name: string;
  category: GroceryCategory;
}

export const MAX_OWN_ITEMS = 300;
export const MAX_ITEM_NAME_LENGTH = 60;

const isCategory = (value: unknown): value is GroceryCategory => GROCERY_CATEGORIES.includes(value as GroceryCategory);

/** Checks a new item from the form or the API. Returns an error message if it can't be added. */
export const cleanOwnItem = (raw: unknown): { item: OwnGroceryItem } | { error: string } => {
  if (!raw || typeof raw !== 'object') return { error: 'Missing item' };
  const { name, category } = raw as Record<string, unknown>;
  const cleanName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (!cleanName) return { error: 'The item needs a name' };
  if (cleanName.length > MAX_ITEM_NAME_LENGTH) return { error: `Names can be up to ${MAX_ITEM_NAME_LENGTH} characters` };
  const listed = findListedName(cleanName);
  if (listed === 'water') return { error: "Water isn't a grocery item" };
  if (listed) return { error: `"${listed}" is already on the list` };
  if (!isCategory(category)) return { error: 'Pick a heading' };
  return { item: { name: cleanName, category } };
};

/** Reads saved items, dropping any that no longer pass the checks (like a name the list now has built in). */
export const cleanOwnItems = (raw: unknown): OwnGroceryItem[] =>
  Array.isArray(raw)
    ? raw.flatMap((entry) => {
        const cleaned = cleanOwnItem(entry);
        return 'item' in cleaned ? [cleaned.item] : [];
      })
    : [];

/**
 * Every grocery item that isn't built in: new items from the person's recipes, plus the items they added.
 * An item they added keeps the heading they picked for it.
 */
export const mergeExtraItems = (
  recipeItems: Map<string, GroceryCategory>,
  ownItems: OwnGroceryItem[]
): Map<string, GroceryCategory> => {
  const merged = new Map(recipeItems);
  ownItems.forEach((item) => merged.set(item.name, item.category));
  return merged;
};
