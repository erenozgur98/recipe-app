// Recipes people make in the app. Shared by the app and the Worker: the shape, the checks, and how they become meals.
import { GROCERY_CATEGORIES, GROCERY_LIST, GroceryCategory } from './grocery';
import { MEAL_TYPES, MY_RECIPES_GROUP, Meal, MealLookup, MealType, getMealByNumber } from './meals';
import { Nutrition } from './nutrition';

/** User recipes are numbered from here up, so they never clash with built-in recipe numbers. */
export const FIRST_USER_RECIPE_NUMBER = 1001;
export const MAX_USER_RECIPES = 500;

const LIMITS = {
  name: 100,
  shortText: 60,
  servings: 40,
  cookTime: 100,
  ingredients: 80,
  steps: 50,
  step: 1000,
  notes: 20,
  note: 500,
  links: 10,
  link: 500,
};

export interface UserIngredient {
  name: string;
  amount?: string;
  unit?: string;
  note?: string;
  /** Only for names that aren't on the grocery list: which heading the new item goes under. */
  category?: GroceryCategory;
}

/** Per serving. Any of them can be left out. */
export interface UserNutrition {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface UserRecipeInput {
  name: string;
  mealType: MealType;
  servings?: string;
  cookTime?: string;
  ingredients: UserIngredient[];
  steps: string[];
  notes: string[];
  links: string[];
  nutrition?: UserNutrition;
}

export interface UserRecipe extends UserRecipeInput {
  number: number;
}

// Grocery list names by lowercase, so "Salmon" matches "salmon".
const MASTER_NAMES = new Map<string, string>(
  GROCERY_CATEGORIES.flatMap((category) => (GROCERY_LIST[category] as readonly string[]).map((name) => [name.toLowerCase(), name]))
);

/** The grocery list's spelling of a name, "water", or null if it's a new item. */
export const findListedName = (name: string): string | null => {
  const lower = name.trim().toLowerCase();
  if (lower === 'water') return 'water';
  return MASTER_NAMES.get(lower) ?? null;
};

const isCategory = (value: unknown): value is GroceryCategory => GROCERY_CATEGORIES.includes(value as GroceryCategory);

const text = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed ? trimmed.slice(0, max) : undefined;
};

const textList = (value: unknown, maxItems: number, maxLength: number): string[] =>
  Array.isArray(value)
    ? value
        .map((entry) => text(entry, maxLength))
        .filter((entry): entry is string => entry !== undefined)
        .slice(0, maxItems)
    : [];

const amount = (value: unknown): number | undefined => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number) || number < 0 || number > 10000) return undefined;
  return Math.round(number * 10) / 10;
};

/** Checks and tidies a recipe from the form or the API. Returns an error message if it can't be saved. */
export const cleanUserRecipe = (raw: unknown): { recipe: UserRecipeInput } | { error: string } => {
  if (!raw || typeof raw !== 'object') return { error: 'Missing recipe' };
  const input = raw as Record<string, unknown>;

  const name = text(input.name, LIMITS.name);
  if (!name) return { error: 'The recipe needs a name' };
  if (!MEAL_TYPES.includes(input.mealType as MealType)) return { error: 'Pick a meal type' };

  const ingredients: UserIngredient[] = [];
  const rawIngredients = Array.isArray(input.ingredients) ? input.ingredients.slice(0, LIMITS.ingredients) : [];
  for (const entry of rawIngredients) {
    if (!entry || typeof entry !== 'object') continue;
    const fields = entry as Record<string, unknown>;
    const typedName = text(fields.name, LIMITS.shortText);
    if (!typedName) continue;
    const listedName = findListedName(typedName);
    if (!listedName && !isCategory(fields.category)) {
      return { error: `Pick a grocery heading for "${typedName}"` };
    }
    ingredients.push({
      name: listedName ?? typedName,
      amount: text(fields.amount, LIMITS.shortText),
      unit: text(fields.unit, LIMITS.shortText),
      note: text(fields.note, LIMITS.shortText),
      category: listedName ? undefined : (fields.category as GroceryCategory),
    });
  }

  const rawNutrition = input.nutrition && typeof input.nutrition === 'object' ? (input.nutrition as Record<string, unknown>) : {};
  const nutrition: UserNutrition = {
    calories: amount(rawNutrition.calories),
    protein: amount(rawNutrition.protein),
    carbs: amount(rawNutrition.carbs),
    fat: amount(rawNutrition.fat),
  };
  const hasNutrition = Object.values(nutrition).some((value) => value !== undefined);

  const links = textList(input.links, LIMITS.links, LIMITS.link);
  const badLink = links.find((link) => !/^https?:\/\/\S+$/i.test(link));
  if (badLink) return { error: `Links must start with http:// or https:// ("${badLink}")` };

  return {
    recipe: {
      name,
      mealType: input.mealType as MealType,
      servings: text(input.servings, LIMITS.servings),
      cookTime: text(input.cookTime, LIMITS.cookTime),
      ingredients,
      steps: textList(input.steps, LIMITS.steps, LIMITS.step),
      notes: textList(input.notes, LIMITS.notes, LIMITS.note),
      links,
      nutrition: hasNutrition ? nutrition : undefined,
    },
  };
};

export const userRecipeToMeal = (recipe: UserRecipe): Meal => {
  const nutrition: Nutrition | undefined = recipe.nutrition
    ? {
        number: recipe.number,
        name: recipe.name,
        basis: 'per serving',
        source: 'mine',
        ...recipe.nutrition,
      }
    : undefined;

  return {
    id: `my-${recipe.number}`,
    number: recipe.number,
    name: recipe.name,
    group: MY_RECIPES_GROUP,
    mealType: recipe.mealType,
    servings: recipe.servings,
    cookTime: recipe.cookTime,
    ingredients: recipe.ingredients.map(({ name, amount: qty, unit, note }) => ({ name, amount: qty, unit, note })),
    steps: recipe.steps,
    notes: recipe.notes.length > 0 ? recipe.notes : undefined,
    links: recipe.links,
    nutrition,
    isMine: true,
  };
};

/** Finds built-in recipes and this person's own. */
export const makeMealLookup = (recipes: UserRecipe[]): MealLookup => {
  const mine = new Map(recipes.map((recipe) => [recipe.number, userRecipeToMeal(recipe)]));
  return (mealNumber) => getMealByNumber(mealNumber) ?? mine.get(mealNumber);
};

/** Grocery items that only exist in this person's recipes, with the heading each goes under. First recipe wins. */
export const getCustomGroceryItems = (recipes: UserRecipe[]): Map<string, GroceryCategory> => {
  const items = new Map<string, GroceryCategory>();
  recipes.forEach((recipe) =>
    recipe.ingredients.forEach((ingredient) => {
      if (ingredient.category && !findListedName(ingredient.name) && !items.has(ingredient.name)) {
        items.set(ingredient.name, ingredient.category);
      }
    })
  );
  return items;
};

/** Reads saved recipes, dropping any that no longer pass the checks. */
export const cleanStoredRecipes = (raw: unknown): UserRecipe[] =>
  Array.isArray(raw)
    ? raw.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const { number } = entry as { number?: unknown };
        if (typeof number !== 'number' || !Number.isInteger(number) || number < FIRST_USER_RECIPE_NUMBER) return [];
        const cleaned = cleanUserRecipe(entry);
        return 'recipe' in cleaned ? [{ ...cleaned.recipe, number }] : [];
      })
    : [];
