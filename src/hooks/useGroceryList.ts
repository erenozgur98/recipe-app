import { useCallback, useMemo } from 'react';
import { GROCERY_LIST, GROCERY_CATEGORIES, GroceryCategory, GroceryItemName } from '../data/grocery';
import { PantryEntry, PantryStatus } from '../data/pantry';
import { useAppData } from './useAppData';
import { PlannedMeal, useWeekPlan } from './useWeekPlan';

export type GroceryView = 'week' | 'all';

/** Every item, items not yet at any store, or one store's id. */
export type StoreFilter = 'all' | 'none' | string;
export const ALL_STORES = 'all';
export const NO_STORE = 'none';

/** One planned meal that uses a grocery item, with that recipe's amounts (blank if the reel gave none). */
export interface GroceryItemUse {
  mealNumber: number;
  mealName: string;
  quantity: string;
  /** People counts added up across every slot the meal is in this week. */
  portions: number;
}

export interface GroceryItem {
  id: string;
  /** A grocery list name, or a new item from one of the person's own recipes. */
  name: string;
  category: GroceryCategory;
  checked: boolean;
  /** Only filled in the week view. */
  uses: GroceryItemUse[];
  /** Ids of the stores this item is picked up at. */
  storeIds: string[];
  /** Added to the list by the person (not built in or from a recipe), so it can be deleted. */
  isOwn: boolean;
  /** Put on this week's list by hand (Planned meals view only). */
  addedToWeek: boolean;
  /** Pantry status, or undefined if it isn't tracked yet. */
  pantryStatus?: PantryStatus;
  section: GrocerySection;
}

/**
 * Where an item goes in the Planned meals view:
 * main: you added it to this week by hand, or the meals need it and you don't have it (or you checked it off)
 * restock: no meal needs it, but you marked it out in the pantry (or checked it off this week)
 * maybe: you're running low on it
 * have: the meals need it and you already have it
 * The Full list puts everything in main.
 */
export type GrocerySection = 'main' | 'restock' | 'maybe' | 'have';

const getSection = (
  view: GroceryView,
  addedToWeek: boolean,
  needed: boolean,
  checked: boolean,
  entry: PantryEntry | undefined
): GrocerySection | null => {
  if (view === 'all' || addedToWeek) return 'main';
  const status = entry?.status;
  if (needed) {
    if (checked) return 'main';
    if (status === 'have') return 'have';
    if (status === 'low') return 'maybe';
    return 'main';
  }
  if (checked || status === 'out') return 'restock';
  if (status === 'low') return 'maybe';
  return null;
};

export interface GroupedGroceryItems {
  category: GroceryCategory;
  items: GroceryItem[];
}

// For each grocery item, which planned meals use it and how much. Each meal shows once, with its total portions.
const getWeekUses = (plannedMeals: PlannedMeal[]): Map<string, GroceryItemUse[]> => {
  const uses = new Map<string, GroceryItemUse[]>();
  plannedMeals.forEach(({ meal, portions }) => {
    const quantitiesByItem = new Map<string, string[]>();
    meal.ingredients.forEach((ingredient) => {
      if (ingredient.name === 'water') return;
      const quantities = quantitiesByItem.get(ingredient.name) ?? [];
      const quantity = [ingredient.amount, ingredient.unit].filter(Boolean).join(' ');
      if (quantity) quantities.push(quantity);
      quantitiesByItem.set(ingredient.name, quantities);
    });
    quantitiesByItem.forEach((quantities, itemName) => {
      const list = uses.get(itemName) ?? [];
      list.push({ mealNumber: meal.number, mealName: meal.name, quantity: quantities.join(' + '), portions });
      uses.set(itemName, list);
    });
  });
  return uses;
};

// Checked items go to the bottom of their heading (or of the list). Each half keeps the list's order.
const sinkChecked = (items: GroceryItem[]): GroceryItem[] => [
  ...items.filter((item) => !item.checked),
  ...items.filter((item) => item.checked),
];

export interface ListedItem {
  name: string;
  category: GroceryCategory;
}

/**
 * Every grocery item in the usual order: by heading, in the list's order, with items that aren't built in
 * (from recipes or added by the person) at the end of their heading, A to Z.
 */
export const getUsualOrder = (customItems: Map<string, GroceryCategory>): ListedItem[] =>
  GROCERY_CATEGORIES.flatMap((category) =>
    [
      ...(GROCERY_LIST[category] as readonly GroceryItemName[]),
      ...Array.from(customItems)
        .filter(([, itemCategory]) => itemCategory === category)
        .map(([name]) => name)
        .sort((a, b) => a.localeCompare(b)),
    ].map((name) => ({ name, category }))
  );

/** Puts items in a store's order. Items not in it come after, keeping the order they had. */
export const sortByStoreOrder = <T extends { name: string }>(items: T[], order: string[]): T[] => {
  if (order.length === 0) return items;
  const position = new Map(order.map((name, index) => [name, index]));
  return items
    .map((item, index) => ({ item, index, place: position.get(item.name) }))
    .sort((a, b) => {
      if (a.place !== undefined && b.place !== undefined) return a.place - b.place;
      if (a.place !== undefined) return -1;
      if (b.place !== undefined) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
};

/** The items marked for a store, in the order they're picked up there. */
export const getStoreItemsInOrder = (
  store: { items: string[]; order: string[] },
  customItems: Map<string, GroceryCategory>
): ListedItem[] => {
  const inStore = new Set(store.items);
  return sortByStoreOrder(
    getUsualOrder(customItems).filter((item) => inStore.has(item.name)),
    store.order
  );
};

/** The grocery list for one week. Checkmarks are saved per week (see useAppData). */
export const useGroceryList = (view: GroceryView, weekId: string | null, storeFilter: StoreFilter = ALL_STORES) => {
  const { plannedMeals, week } = useWeekPlan(weekId);
  const { setItemChecked, checkItems, clearAllChecked, customGroceryItems, stores, ownItems, pantry } = useAppData();

  const checkedItems = useMemo(() => new Set(week?.checked ?? []), [week]);
  const weekItems = useMemo(() => new Set(view === 'week' ? week?.items ?? [] : []), [view, week]);
  const ownNames = useMemo(() => new Set(ownItems.map((item) => item.name)), [ownItems]);
  // A picked store's own order, if it has one.
  const storeOrder = useMemo(
    () => stores.find((store) => store.id === storeFilter)?.order ?? [],
    [storeFilter, stores]
  );
  const weekUses = useMemo(() => getWeekUses(plannedMeals), [plannedMeals]);

  // Item name → ids of the stores it's picked up at, in store order.
  const storesByItem = useMemo(() => {
    const map = new Map<string, string[]>();
    stores.forEach((store) =>
      store.items.forEach((item) => {
        map.set(item, [...(map.get(item) ?? []), store.id]);
      })
    );
    return map;
  }, [stores]);

  const matchesStore = useCallback(
    (name: string) => {
      const ids = storesByItem.get(name) ?? [];
      if (storeFilter === ALL_STORES) return true;
      if (storeFilter === NO_STORE) return ids.length === 0;
      return ids.includes(storeFilter);
    },
    [storeFilter, storesByItem]
  );

  // Every item to show, in the usual order (or the picked store's order), each in its section. The Planned meals
  // view keeps items the meals use, plus pantry items marked out or low.
  const allItems: GroceryItem[] = useMemo(
    () =>
      sortByStoreOrder(
        getUsualOrder(customGroceryItems).flatMap(({ name, category }) => {
          const checked = checkedItems.has(name);
          const entry = pantry.get(name);
          const addedToWeek = weekItems.has(name);
          const section = getSection(view, addedToWeek, weekUses.has(name), checked, entry);
          if (!section || !matchesStore(name)) return [];
          return [
            {
              id: name,
              name,
              category,
              checked,
              uses: view === 'week' ? weekUses.get(name) ?? [] : [],
              storeIds: storesByItem.get(name) ?? [],
              isOwn: ownNames.has(name),
              addedToWeek,
              pantryStatus: entry?.status,
              section,
            },
          ];
        }),
        storeOrder
      ),
    [checkedItems, customGroceryItems, matchesStore, ownNames, pantry, storeOrder, storesByItem, view, weekItems, weekUses]
  );

  const inSection = useCallback(
    (section: GrocerySection) => sinkChecked(allItems.filter((item) => item.section === section)),
    [allItems]
  );

  // What's left to buy: everything except what you already have.
  const groceryItems = useMemo(() => allItems.filter((item) => item.section !== 'have'), [allItems]);
  const mainItems = useMemo(() => allItems.filter((item) => item.section === 'main'), [allItems]);

  // Grouped by heading. With a store order, a heading comes where its first item is in that order.
  const groupedItems: GroupedGroceryItems[] = useMemo(() => {
    const groups = new Map<GroceryCategory, GroceryItem[]>();
    mainItems.forEach((item) => groups.set(item.category, [...(groups.get(item.category) ?? []), item]));
    return Array.from(groups, ([category, items]) => ({ category, items: sinkChecked(items) }));
  }, [mainItems]);

  // One list without headings.
  const flatItems = useMemo(() => sinkChecked(mainItems), [mainItems]);
  const restockItems = useMemo(() => inSection('restock'), [inSection]);
  const maybeItems = useMemo(() => inSection('maybe'), [inSection]);
  const haveItems = useMemo(() => inSection('have'), [inSection]);

  const toggleItem = useCallback(
    (itemId: string) => {
      if (week) setItemChecked(week.id, itemId, !checkedItems.has(itemId));
    },
    [checkedItems, setItemChecked, week]
  );

  const clearChecked = useCallback(() => {
    if (week) clearAllChecked(week.id);
  }, [clearAllChecked, week]);

  const resetAll = clearChecked;

  const checkAll = useCallback(() => {
    if (week) checkItems(week.id, groceryItems.filter((item) => !item.checked).map((item) => item.id));
  }, [checkItems, groceryItems, week]);

  const totalItems = groceryItems.length;
  const checkedCount = groceryItems.filter((item) => item.checked).length;
  const remainingCount = totalItems - checkedCount;

  return {
    groceryItems,
    groupedItems,
    flatItems,
    restockItems,
    maybeItems,
    haveItems,
    toggleItem,
    clearChecked,
    resetAll,
    checkAll,
    totalItems,
    checkedCount,
    remainingCount,
    plannedMealCount: plannedMeals.length,
  };
};
