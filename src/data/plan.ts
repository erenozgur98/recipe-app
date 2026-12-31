// Shared by the app and the Worker: the shape of saved weeks, and checks for anything saved.
import { GROCERY_CATEGORIES, GROCERY_LIST } from './grocery';
import { Day, DAYS, MealLookup, PlannerSlot, PLANNER_SLOTS, getMealByNumber } from './meals';

export type SlotKey = `${Day}-${PlannerSlot}`;

/** One meal in a slot, and how many people it's made for. */
export interface SlotMeal {
  mealNumber: number;
  people: number;
}

export type WeekSlots = Partial<Record<SlotKey, SlotMeal[]>>;

export interface SavedWeek {
  id: string;
  name: string;
  slots: WeekSlots;
  /** Grocery items checked off for this week. */
  checked: string[];
  /** Grocery items put on this week's list by hand, on top of what the meals need. */
  items: string[];
}

/** The old single-week format, one meal per slot. Only used to upload data saved in the browser. */
export type WeekPicks = Partial<Record<SlotKey, number>>;

export const MAX_MEALS_PER_SLOT = 6;
export const MAX_PEOPLE = 20;
export const MAX_WEEK_NAME_LENGTH = 40;
export const MAX_WEEKS = 52;
/** Items one week's list can have added by hand. */
export const MAX_WEEK_ITEMS = 200;

export const slotKey = (day: Day, slot: PlannerSlot): SlotKey => `${day}-${slot}`;

export const isDay = (value: unknown): value is Day => DAYS.includes(value as Day);

export const isPlannerSlot = (value: unknown): value is PlannerSlot => PLANNER_SLOTS.includes(value as PlannerSlot);

/** Week ids are UUIDs made by the app, or hex ids made by the database migration. */
export const isWeekId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9-]{16,64}$/i.test(value);

/** Trimmed name, or null if it's empty or too long. */
export const cleanWeekName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const name = value.trim().replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= MAX_WEEK_NAME_LENGTH ? name : null;
};

const GROCERY_ITEM_NAMES = new Set<string>(
  GROCERY_CATEGORIES.flatMap((category) => GROCERY_LIST[category] as readonly string[])
);

/** Names that only exist in a person's own recipes. Anything with a has() works, like a Set or Map. */
export interface ExtraNames {
  has: (name: string) => boolean;
}

/** On the grocery list, or one of the person's own new items. */
export const isGroceryItemName = (value: unknown, extraNames?: ExtraNames): value is string =>
  typeof value === 'string' && (GROCERY_ITEM_NAMES.has(value) || (extraNames?.has(value) ?? false));

/** True if the meal exists. Any meal can go in any slot. Pass a lookup that includes the person's own recipes. */
export const isValidPick = (mealNumber: unknown, lookup: MealLookup = getMealByNumber): mealNumber is number =>
  typeof mealNumber === 'number' && lookup(mealNumber) !== undefined;

const isValidPeople = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_PEOPLE;

/** Keeps meals that exist, with a whole people count from 1 to MAX_PEOPLE, up to MAX_MEALS_PER_SLOT. */
export const cleanSlotMeals = (raw: unknown, lookup: MealLookup = getMealByNumber): SlotMeal[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is SlotMeal => {
      if (!entry || typeof entry !== 'object') return false;
      const { mealNumber, people } = entry as Record<string, unknown>;
      return isValidPick(mealNumber, lookup) && isValidPeople(people);
    })
    .map(({ mealNumber, people }) => ({ mealNumber, people }))
    .slice(0, MAX_MEALS_PER_SLOT);
};

/** Keeps only real slots, each with a cleaned list of meals. Empty slots are left out. */
export const cleanWeekSlots = (raw: unknown, lookup: MealLookup = getMealByNumber): WeekSlots => {
  const slots: WeekSlots = {};
  if (!raw || typeof raw !== 'object') return slots;
  const saved = raw as Record<string, unknown>;
  DAYS.forEach((day) => {
    PLANNER_SLOTS.forEach((slot) => {
      const key = slotKey(day, slot);
      const meals = cleanSlotMeals(saved[key], lookup);
      if (meals.length > 0) slots[key] = meals;
    });
  });
  return slots;
};

/** Keeps only picks for real slots that point to a real meal. */
export const cleanPicks = (raw: unknown): WeekPicks => {
  const picks: WeekPicks = {};
  if (!raw || typeof raw !== 'object') return picks;
  const saved = raw as Record<string, unknown>;
  DAYS.forEach((day) => {
    PLANNER_SLOTS.forEach((slot) => {
      const key = slotKey(day, slot);
      const mealNumber = saved[key];
      if (isValidPick(mealNumber)) picks[key] = mealNumber;
    });
  });
  return picks;
};

/** Keeps only names that are on the grocery list (or the person's own new items), each once. */
export const cleanChecked = (raw: unknown, extraNames?: ExtraNames): string[] =>
  Array.isArray(raw)
    ? Array.from(new Set(raw.filter((value): value is string => isGroceryItemName(value, extraNames))))
    : [];
