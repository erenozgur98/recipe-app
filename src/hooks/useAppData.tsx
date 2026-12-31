// Loads the signed-in person's weeks, meal picks, grocery checkmarks, own recipes, stores, own grocery items
// and pantry from the Worker,
// and saves every change. Changes show right away and are sent to the server one at a time, in order.
// The data is loaded again when the tab comes back into view, so edits from another device show up.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { api, ServerState } from '../api';
import { GroceryCategory } from '../data/grocery';
import { Day, Meal, MealLookup, PlannerSlot, meals as builtInMeals } from '../data/meals';
import {
  UserRecipe,
  UserRecipeInput,
  cleanStoredRecipes,
  getCustomGroceryItems,
  makeMealLookup,
  userRecipeToMeal,
} from '../data/userRecipes';
import {
  MAX_WEEKS,
  MAX_WEEK_ITEMS,
  MAX_WEEK_NAME_LENGTH,
  SavedWeek,
  SlotMeal,
  cleanChecked,
  cleanPicks,
  cleanSlotMeals,
  cleanWeekName,
  cleanWeekSlots,
  slotKey,
} from '../data/plan';
import { MAX_STORES, Store, cleanStoreName, cleanStores } from '../data/stores';
import { MAX_OWN_ITEMS, OwnGroceryItem, cleanOwnItem, cleanOwnItems, mergeExtraItems } from '../data/groceryItems';
import { PantryEntry, PantryStatus, cleanPantryEntries } from '../data/pantry';

// Keys from when the data lived only in this browser. Read once, then left alone.
const OLD_WEEK_KEY = 'weekly-eats-week-plan-v1';
const OLD_CHECKED_KEY = 'weekly-eats-grocery-checked-v2';
const IMPORTED_KEY = 'weekly-eats-imported-to-server-v1';
// Which week this device last opened. Only a view setting, so it stays in the browser.
const CURRENT_WEEK_KEY = 'weekly-eats-current-week';

const SAVE_ERROR = "Couldn't save your last change. Showing what's saved now.";

export type LoadStatus = 'loading' | 'ready' | 'error';

interface AppDataContextValue {
  status: LoadStatus;
  email: string | null;
  weeks: SavedWeek[];
  /** The week the grocery page shows, and the last week opened in the planner. */
  currentWeekId: string | null;
  setCurrentWeekId: (weekId: string) => void;
  saveError: string | null;
  clearSaveError: () => void;
  /** Adds a week at the end, empty or copied from another week's meals. Returns its id, or null if there are too many. */
  addWeek: (copyFromWeekId?: string) => string | null;
  renameWeek: (weekId: string, name: string) => void;
  /** Does nothing if it's the only week. */
  deleteWeek: (weekId: string) => void;
  setSlotMeals: (weekId: string, day: Day, slot: PlannerSlot, meals: SlotMeal[]) => void;
  setItemChecked: (weekId: string, item: string, checked: boolean) => void;
  checkItems: (weekId: string, items: string[]) => void;
  clearAllChecked: (weekId: string) => void;
  /** Puts an item on one week's list by hand, or takes it off. */
  setWeekItem: (weekId: string, item: string, onList: boolean) => void;
  /** Recipes this person made in the app. */
  recipes: UserRecipe[];
  /** Built-in recipes followed by this person's own. */
  allMeals: Meal[];
  /** Finds any meal by number, built-in or own. */
  getMeal: MealLookup;
  /** Grocery items that aren't built in (from this person's recipes or added by them), with their heading. */
  customGroceryItems: Map<string, GroceryCategory>;
  /** Items this person added to the grocery list themselves. */
  ownItems: OwnGroceryItem[];
  /**
   * Adds a new item to the list, marks it for a store if one is given, and puts it on a week's list if one is given.
   * Without a week it's marked out in the pantry, so it shows under Restock. Returns an error message if it can't be added.
   */
  addGroceryItem: (
    name: string,
    category: GroceryCategory,
    options?: { storeId?: string; weekId?: string }
  ) => { name: string } | { error: string };
  deleteGroceryItem: (name: string) => void;
  /** Show the list under headings (or as one list) when this store is picked. */
  setStoreShowCategories: (storeId: string, show: boolean) => void;
  /** The order items are picked up at this store. */
  setStoreOrder: (storeId: string, order: string[]) => void;
  /** What this person has at home, by item name. Items not in it aren't tracked yet. */
  pantry: Map<string, PantryEntry>;
  /** Marks items as have, low or out. */
  setPantryStatus: (items: string[], status: PantryStatus) => void;
  /** A new staple starts as "have". */
  setStaple: (item: string, staple: boolean) => void;
  /** Saves a new recipe and returns its number. Throws with a readable message if the server says no. */
  createRecipe: (recipe: UserRecipeInput) => Promise<number>;
  updateRecipe: (number: number, recipe: UserRecipeInput) => void;
  /** Also takes it out of every week. */
  deleteRecipe: (number: number) => void;
  /** This person's grocery stores, in the order they were added. */
  stores: Store[];
  /** Returns the new store's id, or null if the name is empty or there are too many stores. */
  addStore: (name: string) => string | null;
  renameStore: (storeId: string, name: string) => void;
  deleteStore: (storeId: string) => void;
  /** Marks a grocery item as picked up (or not) at a store. */
  setItemInStore: (storeId: string, item: string, inStore: boolean) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const cleanState = (
  state: ServerState
): { weeks: SavedWeek[]; recipes: UserRecipe[]; stores: Store[]; ownItems: OwnGroceryItem[]; pantry: PantryEntry[] } => {
  const recipes = cleanStoredRecipes(state.recipes);
  const lookup = makeMealLookup(recipes);
  const ownItems = cleanOwnItems(state.groceryItems);
  const customItems = mergeExtraItems(getCustomGroceryItems(recipes), ownItems);
  return {
    recipes,
    ownItems,
    pantry: cleanPantryEntries(state.pantry, customItems),
    stores: cleanStores(state.stores, customItems),
    weeks: state.weeks.map((week) => ({
      id: week.id,
      name: week.name,
      slots: cleanWeekSlots(week.slots, lookup),
      checked: cleanChecked(week.checked, customItems),
      items: cleanChecked(week.items, customItems),
    })),
  };
};

// Uploads data saved in this browser before the move to Cloudflare, once, if the account is still empty.
const importBrowserData = async (state: ServerState): Promise<ServerState> => {
  if (localStorage.getItem(IMPORTED_KEY)) return state;

  const picks = cleanPicks(readJson(OLD_WEEK_KEY));
  const checked = cleanChecked(readJson(OLD_CHECKED_KEY));
  const hasLocalData = Object.keys(picks).length > 0 || checked.length > 0;
  const serverIsEmpty = state.weeks.every((week) => Object.keys(week.slots).length === 0 && week.checked.length === 0);

  if (!hasLocalData || !serverIsEmpty) {
    localStorage.setItem(IMPORTED_KEY, new Date().toISOString());
    return state;
  }

  const result = await api.importLocalData(picks, checked);
  localStorage.setItem(IMPORTED_KEY, new Date().toISOString());
  return result.state;
};

// "Week N", one higher than the highest numbered week so far.
const nextWeekName = (weeks: SavedWeek[]): string => {
  const highest = weeks.reduce((max, week) => {
    const match = /^Week (\d+)$/.exec(week.name);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `Week ${Math.max(highest, weeks.length) + 1}`;
};

const copyName = (name: string): string => `${name.slice(0, MAX_WEEK_NAME_LENGTH - 5)} copy`;

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [email, setEmail] = useState<string | null>(null);
  const [weeks, setWeeksState] = useState<SavedWeek[]>([]);
  const [recipes, setRecipesState] = useState<UserRecipe[]>([]);
  const [stores, setStoresState] = useState<Store[]>([]);
  const [ownItems, setOwnItemsState] = useState<OwnGroceryItem[]>([]);
  const [pantryEntries, setPantryState] = useState<PantryEntry[]>([]);
  const [storedWeekId, setStoredWeekId] = useState<string | null>(() => localStorage.getItem(CURRENT_WEEK_KEY));
  const [saveError, setSaveError] = useState<string | null>(null);

  // The latest weeks and recipes, for changes that need to read them right away.
  const weeksRef = useRef<SavedWeek[]>([]);
  const recipesRef = useRef<UserRecipe[]>([]);
  const storesRef = useRef<Store[]>([]);
  const ownItemsRef = useRef<OwnGroceryItem[]>([]);
  const pantryRef = useRef<PantryEntry[]>([]);
  const readyRef = useRef(false);
  // Goes up on every local change, so a load that started before the change doesn't overwrite it.
  const changeCountRef = useRef(0);
  const pendingSavesRef = useRef(0);
  const reloadAfterSavesRef = useRef(false);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const setWeeks = useCallback((next: SavedWeek[]) => {
    weeksRef.current = next;
    setWeeksState(next);
  }, []);

  const setRecipes = useCallback((next: UserRecipe[]) => {
    recipesRef.current = next;
    setRecipesState(next);
  }, []);

  const setStores = useCallback((next: Store[]) => {
    storesRef.current = next;
    setStoresState(next);
  }, []);

  const setOwnItems = useCallback((next: OwnGroceryItem[]) => {
    ownItemsRef.current = next;
    setOwnItemsState(next);
  }, []);

  const setPantryEntries = useCallback((next: PantryEntry[]) => {
    pantryRef.current = next;
    setPantryState(next);
  }, []);

  const updateStore = useCallback(
    (storeId: string, change: (store: Store) => Store) => {
      setStores(storesRef.current.map((store) => (store.id === storeId ? change(store) : store)));
    },
    [setStores]
  );

  const updateWeek = useCallback(
    (weekId: string, change: (week: SavedWeek) => SavedWeek) => {
      setWeeks(weeksRef.current.map((week) => (week.id === weekId ? change(week) : week)));
    },
    [setWeeks]
  );

  const applyState = useCallback(
    (state: ServerState) => {
      const cleaned = cleanState(state);
      setEmail(state.email);
      setRecipes(cleaned.recipes);
      setOwnItems(cleaned.ownItems);
      setPantryEntries(cleaned.pantry);
      setStores(cleaned.stores);
      setWeeks(cleaned.weeks);
    },
    [setRecipes, setOwnItems, setPantryEntries, setStores, setWeeks]
  );

  const reload = useCallback(async () => {
    if (!readyRef.current) return;
    if (pendingSavesRef.current > 0) {
      reloadAfterSavesRef.current = true;
      return;
    }
    const changeCountAtStart = changeCountRef.current;
    try {
      const state = await api.getState();
      if (changeCountRef.current !== changeCountAtStart || pendingSavesRef.current > 0) return;
      applyState(state);
    } catch {
      // Keep showing what's on screen. The next save or reload will try again.
    }
  }, [applyState]);

  const finishSave = useCallback(() => {
    pendingSavesRef.current -= 1;
    if (pendingSavesRef.current === 0 && reloadAfterSavesRef.current) {
      reloadAfterSavesRef.current = false;
      void reload();
    }
  }, [reload]);

  const save = useCallback(
    (send: () => Promise<unknown>) => {
      changeCountRef.current += 1;
      pendingSavesRef.current += 1;
      saveQueueRef.current = saveQueueRef.current
        .then(() => send())
        .then(finishSave, () => {
          setSaveError(SAVE_ERROR);
          // Reload once the queue is empty, to show what the server really has.
          reloadAfterSavesRef.current = true;
          finishSave();
        });
    },
    [finishSave]
  );

  // Like save, but the caller waits for the result and handles errors itself (used to create recipes).
  const saveAndWait = useCallback(
    <T,>(send: () => Promise<T>): Promise<T> => {
      changeCountRef.current += 1;
      pendingSavesRef.current += 1;
      const result = saveQueueRef.current.then(() => send());
      saveQueueRef.current = result.then(finishSave, finishSave);
      return result;
    },
    [finishSave]
  );

  // First load, plus the one-time upload of data saved in this browser.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const state = await importBrowserData(await api.getState());
        if (cancelled) return;
        applyState(state);
        readyRef.current = true;
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyState]);

  // Load again when the tab or window comes back, to pick up changes from other devices.
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
  }, [reload]);

  // Falls back to the first week if the saved one was deleted (here or on another device).
  const currentWeekId = weeks.some((week) => week.id === storedWeekId) ? storedWeekId : weeks[0]?.id ?? null;

  const setCurrentWeekId = useCallback((weekId: string) => {
    setStoredWeekId(weekId);
    localStorage.setItem(CURRENT_WEEK_KEY, weekId);
  }, []);

  const addWeek = useCallback(
    (copyFromWeekId?: string) => {
      const current = weeksRef.current;
      if (current.length >= MAX_WEEKS) return null;
      const source = copyFromWeekId ? current.find((week) => week.id === copyFromWeekId) : undefined;
      const id = crypto.randomUUID();
      const name = source ? copyName(source.name) : nextWeekName(current);
      const slots = source ? cleanWeekSlots(source.slots, makeMealLookup(recipesRef.current)) : {};
      // A copy keeps the items added by hand, like the server does, but not the checkmarks.
      setWeeks([...current, { id, name, slots, checked: [], items: source ? [...source.items] : [] }]);
      save(() => api.createWeek(id, name, source?.id));
      return id;
    },
    [save, setWeeks]
  );

  const renameWeek = useCallback(
    (weekId: string, rawName: string) => {
      const name = cleanWeekName(rawName);
      if (!name) return;
      updateWeek(weekId, (week) => ({ ...week, name }));
      save(() => api.renameWeek(weekId, name));
    },
    [save, updateWeek]
  );

  const deleteWeek = useCallback(
    (weekId: string) => {
      if (weeksRef.current.length <= 1) return;
      setWeeks(weeksRef.current.filter((week) => week.id !== weekId));
      save(() => api.deleteWeek(weekId));
    },
    [save, setWeeks]
  );

  const setSlotMeals = useCallback(
    (weekId: string, day: Day, slot: PlannerSlot, rawMeals: SlotMeal[]) => {
      const meals = cleanSlotMeals(rawMeals, makeMealLookup(recipesRef.current));
      const key = slotKey(day, slot);
      updateWeek(weekId, (week) => {
        const slots = { ...week.slots };
        if (meals.length > 0) {
          slots[key] = meals;
        } else {
          delete slots[key];
        }
        return { ...week, slots };
      });
      save(() => api.setSlotMeals(weekId, day, slot, meals));
    },
    [save, updateWeek]
  );

  // Saves pantry entries: shows them right away, then sends them in one request.
  const updatePantry = useCallback(
    (changes: PantryEntry[]) => {
      if (changes.length === 0) return;
      const byItem = new Map(pantryRef.current.map((entry) => [entry.item, entry]));
      changes.forEach((entry) => byItem.set(entry.item, entry));
      setPantryEntries(Array.from(byItem.values()));
      save(() => api.setPantry(changes));
    },
    [save, setPantryEntries]
  );

  const setPantryStatus = useCallback(
    (items: string[], status: PantryStatus) => {
      const current = new Map(pantryRef.current.map((entry) => [entry.item, entry]));
      updatePantry(
        Array.from(new Set(items))
          .filter((item) => current.get(item)?.status !== status)
          .map((item) => ({ item, status, staple: current.get(item)?.staple ?? false }))
      );
    },
    [updatePantry]
  );

  const setStaple = useCallback(
    (item: string, staple: boolean) => {
      const current = pantryRef.current.find((entry) => entry.item === item);
      updatePantry([{ item, staple, status: current?.status ?? 'have' }]);
    },
    [updatePantry]
  );

  // Checking something off on the grocery list means you bought it, so it's in the pantry now.
  // Unchecking means you still need it, so it goes back to out and stays on the list.
  const setItemChecked = useCallback(
    (weekId: string, item: string, isChecked: boolean) => {
      updateWeek(weekId, (week) => {
        const others = week.checked.filter((name) => name !== item);
        return { ...week, checked: isChecked ? [...others, item] : others };
      });
      save(() => (isChecked ? api.checkItem(weekId, item) : api.uncheckItem(weekId, item)));
      setPantryStatus([item], isChecked ? 'have' : 'out');
    },
    [save, setPantryStatus, updateWeek]
  );

  const checkItems = useCallback(
    (weekId: string, items: string[]) => {
      if (items.length === 0) return;
      updateWeek(weekId, (week) => ({ ...week, checked: Array.from(new Set([...week.checked, ...items])) }));
      save(() => api.checkItems(weekId, items));
      setPantryStatus(items, 'have');
    },
    [save, setPantryStatus, updateWeek]
  );

  const clearAllChecked = useCallback(
    (weekId: string) => {
      updateWeek(weekId, (week) => ({ ...week, checked: [] }));
      save(() => api.clearChecked(weekId));
    },
    [save, updateWeek]
  );

  // Taking an item off the week also drops its checkmark, so it doesn't stay behind under Restock.
  // The pantry is left alone either way.
  const setWeekItem = useCallback(
    (weekId: string, item: string, onList: boolean) => {
      const week = weeksRef.current.find((candidate) => candidate.id === weekId);
      if (!week) return;
      if (onList) {
        if (week.items.includes(item) || week.items.length >= MAX_WEEK_ITEMS) return;
        updateWeek(weekId, (current) => ({ ...current, items: [...current.items, item] }));
        save(() => api.addWeekItem(weekId, item));
        return;
      }
      const wasChecked = week.checked.includes(item);
      updateWeek(weekId, (current) => ({
        ...current,
        items: current.items.filter((name) => name !== item),
        checked: current.checked.filter((name) => name !== item),
      }));
      save(() => api.removeWeekItem(weekId, item));
      if (wasChecked) save(() => api.uncheckItem(weekId, item));
    },
    [save, updateWeek]
  );

  const createRecipe = useCallback(
    async (recipe: UserRecipeInput) => {
      try {
        const { number } = await saveAndWait(() => api.createRecipe(recipe));
        setRecipes([...recipesRef.current, { ...recipe, number }]);
        return number;
      } catch (error) {
        throw new Error(error instanceof Error ? error.message : "Couldn't save the recipe");
      }
    },
    [saveAndWait, setRecipes]
  );

  const updateRecipe = useCallback(
    (number: number, recipe: UserRecipeInput) => {
      setRecipes(recipesRef.current.map((entry) => (entry.number === number ? { ...recipe, number } : entry)));
      save(() => api.updateRecipe(number, recipe));
    },
    [save, setRecipes]
  );

  const deleteRecipe = useCallback(
    (number: number) => {
      setRecipes(recipesRef.current.filter((entry) => entry.number !== number));
      // Take it out of every slot, like the server does.
      setWeeks(
        weeksRef.current.map((week) => {
          const slots = { ...week.slots };
          (Object.keys(slots) as (keyof typeof slots)[]).forEach((key) => {
            const remaining = (slots[key] ?? []).filter((entry) => entry.mealNumber !== number);
            if (remaining.length > 0) {
              slots[key] = remaining;
            } else {
              delete slots[key];
            }
          });
          return { ...week, slots };
        })
      );
      save(() => api.deleteRecipe(number));
    },
    [save, setRecipes, setWeeks]
  );

  const addStore = useCallback(
    (rawName: string) => {
      const name = cleanStoreName(rawName);
      if (!name || storesRef.current.length >= MAX_STORES) return null;
      const id = crypto.randomUUID();
      setStores([...storesRef.current, { id, name, items: [], showCategories: true, order: [] }]);
      save(() => api.createStore(id, name));
      return id;
    },
    [save, setStores]
  );

  const renameStore = useCallback(
    (storeId: string, rawName: string) => {
      const name = cleanStoreName(rawName);
      if (!name) return;
      setStores(storesRef.current.map((store) => (store.id === storeId ? { ...store, name } : store)));
      save(() => api.renameStore(storeId, name));
    },
    [save, setStores]
  );

  const deleteStore = useCallback(
    (storeId: string) => {
      setStores(storesRef.current.filter((store) => store.id !== storeId));
      save(() => api.deleteStore(storeId));
    },
    [save, setStores]
  );

  const setItemInStore = useCallback(
    (storeId: string, item: string, inStore: boolean) => {
      setStores(
        storesRef.current.map((store) => {
          if (store.id !== storeId) return store;
          const others = store.items.filter((name) => name !== item);
          return { ...store, items: inStore ? [...others, item] : others };
        })
      );
      save(() => (inStore ? api.addStoreItem(storeId, item) : api.removeStoreItem(storeId, item)));
    },
    [save, setStores]
  );

  const setStoreShowCategories = useCallback(
    (storeId: string, show: boolean) => {
      updateStore(storeId, (store) => ({ ...store, showCategories: show }));
      save(() => api.updateStoreSettings(storeId, { showCategories: show }));
    },
    [save, updateStore]
  );

  const setStoreOrder = useCallback(
    (storeId: string, rawOrder: string[]) => {
      const order = Array.from(new Set(rawOrder));
      updateStore(storeId, (store) => ({ ...store, order }));
      save(() => api.updateStoreSettings(storeId, { order }));
    },
    [save, updateStore]
  );

  const addGroceryItem = useCallback(
    (
      name: string,
      category: GroceryCategory,
      { storeId, weekId }: { storeId?: string; weekId?: string } = {}
    ): { name: string } | { error: string } => {
      const cleaned = cleanOwnItem({ name, category });
      if ('error' in cleaned) return cleaned;
      const { item } = cleaned;
      const current = ownItemsRef.current;
      const existing = current.find((entry) => entry.name.toLowerCase() === item.name.toLowerCase());
      if (existing) return { error: `"${existing.name}" is already on the list` };
      if (getCustomGroceryItems(recipesRef.current).has(item.name)) {
        return { error: `"${item.name}" is already on the list` };
      }
      if (current.length >= MAX_OWN_ITEMS) return { error: `You can add up to ${MAX_OWN_ITEMS} items` };

      setOwnItems([...current, item]);
      save(() => api.addGroceryItem(item.name, item.category));
      if (storeId && storesRef.current.some((store) => store.id === storeId)) {
        updateStore(storeId, (store) => ({ ...store, items: [...store.items.filter((n) => n !== item.name), item.name] }));
        save(() => api.addStoreItem(storeId, item.name));
      }
      // A new item is something you need: on the week's list if one is given, otherwise under Restock.
      if (weekId && weeksRef.current.some((week) => week.id === weekId)) {
        setWeekItem(weekId, item.name, true);
      } else {
        setPantryStatus([item.name], 'out');
      }
      return { name: item.name };
    },
    [save, setOwnItems, setPantryStatus, setWeekItem, updateStore]
  );

  const deleteGroceryItem = useCallback(
    (name: string) => {
      setOwnItems(ownItemsRef.current.filter((item) => item.name !== name));
      save(() => api.deleteGroceryItem(name));
    },
    [save, setOwnItems]
  );

  const allMeals = useMemo(() => [...builtInMeals, ...recipes.map(userRecipeToMeal)], [recipes]);
  const getMeal = useMemo(() => makeMealLookup(recipes), [recipes]);
  const customGroceryItems = useMemo(
    () => mergeExtraItems(getCustomGroceryItems(recipes), ownItems),
    [recipes, ownItems]
  );

  const pantry = useMemo(() => new Map(pantryEntries.map((entry) => [entry.item, entry])), [pantryEntries]);

  const clearSaveError = useCallback(() => setSaveError(null), []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      pantry,
      setPantryStatus,
      setStaple,
      ownItems,
      addGroceryItem,
      deleteGroceryItem,
      setStoreShowCategories,
      setStoreOrder,
      stores,
      addStore,
      renameStore,
      deleteStore,
      setItemInStore,
      recipes,
      allMeals,
      getMeal,
      customGroceryItems,
      createRecipe,
      updateRecipe,
      deleteRecipe,
      status,
      email,
      weeks,
      currentWeekId,
      setCurrentWeekId,
      saveError,
      clearSaveError,
      addWeek,
      renameWeek,
      deleteWeek,
      setSlotMeals,
      setItemChecked,
      checkItems,
      clearAllChecked,
      setWeekItem,
    }),
    [
      setWeekItem,
      pantry,
      setPantryStatus,
      setStaple,
      ownItems,
      addGroceryItem,
      deleteGroceryItem,
      setStoreShowCategories,
      setStoreOrder,
      stores,
      addStore,
      renameStore,
      deleteStore,
      setItemInStore,
      recipes,
      allMeals,
      getMeal,
      customGroceryItems,
      createRecipe,
      updateRecipe,
      deleteRecipe,
      status,
      email,
      weeks,
      currentWeekId,
      setCurrentWeekId,
      saveError,
      clearSaveError,
      addWeek,
      renameWeek,
      deleteWeek,
      setSlotMeals,
      setItemChecked,
      checkItems,
      clearAllChecked,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = (): AppDataContextValue => {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used inside AppDataProvider');
  return context;
};
