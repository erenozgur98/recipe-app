// Shared by the app and the Worker: what a person has at home.
import { ExtraNames, isGroceryItemName } from './plan';

/** Have it, running low, or out of it. An item with no entry isn't tracked yet, which counts as not having it. */
export type PantryStatus = 'have' | 'low' | 'out';
export const PANTRY_STATUSES: PantryStatus[] = ['have', 'low', 'out'];

export interface PantryEntry {
  item: string;
  status: PantryStatus;
  /** Usually there, like salt or oil. "Cooked it" leaves staples alone. */
  staple: boolean;
}

/** The most entries one save can change (more than every item on the list). */
export const MAX_PANTRY_CHANGES = 1000;

export const isPantryStatus = (value: unknown): value is PantryStatus => PANTRY_STATUSES.includes(value as PantryStatus);

/** Keeps entries for real grocery items with a known status. If an item shows up twice, the last one wins. */
export const cleanPantryEntries = (raw: unknown, extraNames?: ExtraNames): PantryEntry[] => {
  if (!Array.isArray(raw)) return [];
  const byItem = new Map<string, PantryEntry>();
  raw.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const { item, status, staple } = entry as Record<string, unknown>;
    if (!isGroceryItemName(item, extraNames) || !isPantryStatus(status)) return;
    byItem.set(item, { item, status, staple: staple === true || staple === 1 });
  });
  return Array.from(byItem.values());
};

/** Have and low both count as having it. */
export const hasItem = (status: PantryStatus | undefined): boolean => status === 'have' || status === 'low';

/** The grocery items a meal uses, each once. Water isn't a grocery item. */
export const getMealItems = (ingredients: { name: string }[]): string[] =>
  Array.from(new Set(ingredients.map((ingredient) => ingredient.name).filter((name) => name !== 'water')));

export interface PantryCheck {
  /** Grocery items the meals use. */
  total: number;
  /** Items you don't have (out, or not tracked yet). */
  missing: string[];
  /** Items you have but are running low on. */
  low: string[];
}

/** How much of a meal (or a whole week) you already have. */
export const checkPantry = (items: string[], pantry: Map<string, PantryEntry>): PantryCheck => {
  const unique = Array.from(new Set(items));
  return {
    total: unique.length,
    missing: unique.filter((item) => !hasItem(pantry.get(item)?.status)),
    low: unique.filter((item) => pantry.get(item)?.status === 'low'),
  };
};
