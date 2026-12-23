import { useState, useEffect, useCallback, useMemo } from 'react';
import { GROCERY_LIST, GROCERY_CATEGORIES, GroceryCategory, GroceryItemName } from '../data/grocery';
import { Meal } from '../data/meals';
import { useWeekPlan } from './useWeekPlan';

// New key so checkmarks from the old meal list don't carry over.
const STORAGE_KEY = 'weekly-eats-grocery-checked-v2';

export type GroceryView = 'week' | 'all';

/** One planned meal that uses a grocery item, with that recipe's amounts (blank if the reel gave none). */
export interface GroceryItemUse {
  mealNumber: number;
  mealName: string;
  quantity: string;
}

export interface GroceryItem {
  id: GroceryItemName;
  name: GroceryItemName;
  category: GroceryCategory;
  checked: boolean;
  /** Only filled in the week view. */
  uses: GroceryItemUse[];
}

export interface GroupedGroceryItems {
  category: GroceryCategory;
  items: GroceryItem[];
}

// For each grocery item, which planned meals use it and how much. Each meal counts once.
const getWeekUses = (plannedMeals: Meal[]): Map<string, GroceryItemUse[]> => {
  const uses = new Map<string, GroceryItemUse[]>();
  plannedMeals.forEach((meal) => {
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
      list.push({ mealNumber: meal.number, mealName: meal.name, quantity: quantities.join(' + ') });
      uses.set(itemName, list);
    });
  });
  return uses;
};

export const useGroceryList = (view: GroceryView) => {
  const { plannedMeals } = useWeekPlan();

  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? new Set<string>(JSON.parse(stored)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(checkedItems)));
  }, [checkedItems]);

  const weekUses = useMemo(() => getWeekUses(plannedMeals), [plannedMeals]);

  // Grocery items in the list's order, grouped by heading. The week view keeps only items the planned meals use.
  const groupedItems: GroupedGroceryItems[] = useMemo(
    () =>
      GROCERY_CATEGORIES.map((category) => ({
        category,
        items: (GROCERY_LIST[category] as readonly GroceryItemName[])
          .filter((name) => view === 'all' || weekUses.has(name))
          .map((name) => ({
            id: name,
            name,
            category,
            checked: checkedItems.has(name),
            uses: view === 'week' ? weekUses.get(name) ?? [] : [],
          })),
      })).filter((group) => group.items.length > 0),
    [checkedItems, view, weekUses]
  );

  const groceryItems = useMemo(() => groupedItems.flatMap((group) => group.items), [groupedItems]);

  const toggleItem = useCallback((itemId: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }, []);

  const clearChecked = useCallback(() => {
    setCheckedItems(new Set());
  }, []);

  const resetAll = useCallback(() => {
    setCheckedItems(new Set());
  }, []);

  const checkAll = useCallback(() => {
    setCheckedItems((prev) => new Set([...Array.from(prev), ...groceryItems.map((item) => item.id)]));
  }, [groceryItems]);

  const totalItems = groceryItems.length;
  const checkedCount = groceryItems.filter((item) => item.checked).length;
  const remainingCount = totalItems - checkedCount;

  return {
    groceryItems,
    groupedItems,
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
