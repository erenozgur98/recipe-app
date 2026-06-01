import { useState, useEffect, useCallback, useMemo } from 'react';
import { weeklyMeals, Ingredient, IngredientCategory } from '../data/meals';

const STORAGE_KEY = 'weekly-eats-checked-items';

export interface GroceryItem {
  id: string;
  name: string;
  amount: string;
  unit: string;
  category: IngredientCategory;
  checked: boolean;
}

export interface GroupedGroceryItems {
  category: IngredientCategory;
  items: GroceryItem[];
}

const CATEGORY_ORDER: IngredientCategory[] = [
  'Meat & Seafood',
  'Produce (Veg)',
  'Produce (Fruit)',
  'Grains & GF Staples',
  'Canned & Dried',
  'Plant Proteins & Seeds',
  'Condiments & Oils',
  'Spices & Pantry',
  'Dairy Alternatives',
];

const normalizeIngredientName = (name: string): string => {
  return name.toLowerCase().trim();
};

const createIngredientId = (ingredient: Ingredient): string => {
  return `${normalizeIngredientName(ingredient.name)}-${ingredient.unit}`;
};

const consolidateIngredients = (ingredients: Ingredient[]): Map<string, Ingredient & { combinedAmount: string }> => {
  const consolidated = new Map<string, Ingredient & { combinedAmount: string }>();

  ingredients.forEach((ingredient) => {
    const id = createIngredientId(ingredient);
    const existing = consolidated.get(id);

    if (existing) {
      // Try to add amounts if they're numeric
      const existingNum = parseFloat(existing.amount.replace(/[^\d.\/]/g, ''));
      const newNum = parseFloat(ingredient.amount.replace(/[^\d.\/]/g, ''));

      if (!isNaN(existingNum) && !isNaN(newNum)) {
        // Handle fractions like "1/2"
        const evalFraction = (str: string): number => {
          if (str.includes('/')) {
            const [num, denom] = str.split('/').map(Number);
            return num / denom;
          }
          return parseFloat(str);
        };

        const total = evalFraction(existing.amount) + evalFraction(ingredient.amount);

        // Format the total nicely
        let formattedTotal: string;
        if (total === Math.floor(total)) {
          formattedTotal = String(total);
        } else if (total < 1) {
          // Keep as fraction if less than 1
          const fractionMap: Record<number, string> = {
            0.25: '1/4',
            0.33: '1/3',
            0.5: '1/2',
            0.67: '2/3',
            0.75: '3/4',
          };
          const closest = Object.keys(fractionMap)
            .map(Number)
            .reduce((a, b) => (Math.abs(b - total) < Math.abs(a - total) ? b : a));
          formattedTotal = fractionMap[closest] || total.toFixed(1);
        } else {
          formattedTotal = total.toFixed(1).replace(/\.0$/, '');
        }

        consolidated.set(id, {
          ...existing,
          combinedAmount: formattedTotal,
        });
      } else {
        // Can't add, just keep the first one with a note
        consolidated.set(id, {
          ...existing,
          combinedAmount: `${existing.combinedAmount} + ${ingredient.amount}`,
        });
      }
    } else {
      consolidated.set(id, {
        ...ingredient,
        combinedAmount: ingredient.amount,
      });
    }
  });

  return consolidated;
};

export const useGroceryList = () => {
  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Persist to localStorage whenever checked items change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(checkedItems)));
  }, [checkedItems]);

  // Consolidate all ingredients from weekly meals
  const groceryItems: GroceryItem[] = useMemo(() => {
    const allIngredients = weeklyMeals.flatMap((meal) => meal.ingredients);
    const consolidated = consolidateIngredients(allIngredients);

    return Array.from(consolidated.entries()).map(([id, ingredient]) => ({
      id,
      name: ingredient.name,
      amount: ingredient.combinedAmount,
      unit: ingredient.unit,
      category: ingredient.category,
      checked: checkedItems.has(id),
    }));
  }, [checkedItems]);

  // Group items by category
  const groupedItems: GroupedGroceryItems[] = useMemo(() => {
    const groups = new Map<IngredientCategory, GroceryItem[]>();

    groceryItems.forEach((item) => {
      const existing = groups.get(item.category) || [];
      groups.set(item.category, [...existing, item]);
    });

    return CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => ({
      category,
      items: groups.get(category)!.sort((a, b) => a.name.localeCompare(b.name)),
    }));
  }, [groceryItems]);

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
    const allIds = groceryItems.map((item) => item.id);
    setCheckedItems(new Set(allIds));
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
  };
};
