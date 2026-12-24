// Shared by the app and the Worker: each person's grocery stores and the items they get at each one.
import { ExtraNames, cleanChecked, isWeekId } from './plan';

export interface Store {
  id: string;
  name: string;
  /** Grocery item names picked up at this store. */
  items: string[];
  /** Show the list under headings when this store is picked. Off shows one list. */
  showCategories: boolean;
  /** Item names in the order they're picked up here. Items not in it come after, in the usual order. */
  order: string[];
}

export const MAX_STORES = 30;
export const MAX_STORE_NAME_LENGTH = 40;

/** Store ids are UUIDs made by the app, same format as week ids. */
export const isStoreId = isWeekId;

/** Trimmed name, or null if it's empty or too long. */
export const cleanStoreName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const name = value.trim().replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= MAX_STORE_NAME_LENGTH ? name : null;
};

/** Keeps stores with a good id and name. Items not on the grocery list (or the person's new items) are left out. */
export const cleanStores = (raw: unknown, extraNames?: ExtraNames): Store[] =>
  Array.isArray(raw)
    ? raw.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const { id, name, items, showCategories, order } = entry as Record<string, unknown>;
        const cleanName = cleanStoreName(name);
        if (!isStoreId(id) || !cleanName) return [];
        return [
          {
            id,
            name: cleanName,
            items: cleanChecked(items, extraNames),
            showCategories: typeof showCategories === 'boolean' ? showCategories : true,
            order: cleanChecked(order, extraNames),
          },
        ];
      })
    : [];
