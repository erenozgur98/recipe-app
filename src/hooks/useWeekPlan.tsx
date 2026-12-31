import { useCallback, useMemo } from 'react';
import { DAYS, Day, Meal, MealLookup, PLANNER_SLOTS, PlannerSlot } from '../data/meals';
import { MAX_MEALS_PER_SLOT, MAX_PEOPLE, SavedWeek, SlotMeal, slotKey } from '../data/plan';
import { useAppData } from './useAppData';

/** A meal in a slot, with how many people it's for. */
export interface PlannedSlotMeal {
  meal: Meal;
  people: number;
}

/** A meal planned somewhere in the week, with its people counts added up across every slot it's in. */
export interface PlannedMeal {
  meal: Meal;
  portions: number;
}

export interface WeekSummary {
  /** Each planned meal once, sorted by number. */
  plannedMeals: PlannedMeal[];
  /** Slots with at least one meal. */
  filledSlots: number;
  /** Your protein: per-serving numbers only, each meal counted once per slot whatever its people count. */
  weekProtein: number;
  /** Meals in the week, counting a meal again for each slot it's in. */
  mealCount: number;
  /** How many of those have a per-serving protein number, so they count toward weekProtein. */
  proteinMealCount: number;
}

/** "1 of 4 meals" style note for the protein total. */
export const describeProteinCount = ({
  mealCount,
  proteinMealCount,
}: Pick<WeekSummary, 'mealCount' | 'proteinMealCount'>): string =>
  `${proteinMealCount} of ${mealCount} ${mealCount === 1 ? 'meal' : 'meals'}`;

const toPlanned = (meals: SlotMeal[] | undefined, getMeal: MealLookup): PlannedSlotMeal[] =>
  (meals ?? []).flatMap(({ mealNumber, people }) => {
    const meal = getMeal(mealNumber);
    return meal ? [{ meal, people }] : [];
  });

/** Pass getMeal from useAppData so the person's own recipes are found too. */
export const summarizeWeek = (week: SavedWeek | undefined, getMeal: MealLookup): WeekSummary => {
  const portionsByMeal = new Map<number, PlannedMeal>();
  let filledSlots = 0;
  let protein = 0;
  let mealCount = 0;
  let proteinMealCount = 0;

  DAYS.forEach((day) => {
    PLANNER_SLOTS.forEach((slot) => {
      const slotMeals = toPlanned(week?.slots[slotKey(day, slot)], getMeal);
      if (slotMeals.length > 0) filledSlots += 1;
      slotMeals.forEach(({ meal, people }) => {
        const planned = portionsByMeal.get(meal.number) ?? { meal, portions: 0 };
        planned.portions += people;
        portionsByMeal.set(meal.number, planned);
        mealCount += 1;
        if (meal.nutrition?.basis === 'per serving' && meal.nutrition.protein !== undefined) {
          protein += meal.nutrition.protein;
          proteinMealCount += 1;
        }
      });
    });
  });

  return {
    plannedMeals: Array.from(portionsByMeal.values()).sort((a, b) => a.meal.number - b.meal.number),
    filledSlots,
    weekProtein: Math.round(protein * 10) / 10,
    mealCount,
    proteinMealCount,
  };
};

interface WeekPlanValue extends WeekSummary {
  week: SavedWeek | undefined;
  getSlotMeals: (day: Day, slot: PlannerSlot) => PlannedSlotMeal[];
  /** Adds a meal to the slot. If it's already there, adds a person to it instead. */
  addMeal: (day: Day, slot: PlannerSlot, mealNumber: number) => void;
  /** Swaps the meal at this position, keeping its people count. */
  replaceMeal: (day: Day, slot: PlannerSlot, index: number, mealNumber: number) => void;
  removeMeal: (day: Day, slot: PlannerSlot, index: number) => void;
  setPeople: (day: Day, slot: PlannerSlot, index: number, people: number) => void;
  /** True if the meal can be put in the slot: it's already there (people add up) or the slot has room. */
  canPlace: (day: Day, slot: PlannerSlot, mealNumber: number) => boolean;
  /** Copies a meal, with its people count, to another slot. Returns false if that slot is full. */
  copyMeal: (from: MealPosition, to: SlotPosition) => boolean;
  /** Moves a meal, with its people count, to another slot. Returns false if that slot is full. */
  moveMeal: (from: MealPosition, to: SlotPosition) => boolean;
}

export interface SlotPosition {
  day: Day;
  slot: PlannerSlot;
}

/** One meal in the week: its slot and its place in that slot. */
export interface MealPosition extends SlotPosition {
  index: number;
}

/** One week of the signed-in person's plan. Changes are saved to the server (see useAppData). */
export const useWeekPlan = (weekId: string | null): WeekPlanValue => {
  const { weeks, setSlotMeals, getMeal } = useAppData();
  const week = weeks.find((candidate) => candidate.id === weekId);

  const rawSlot = useCallback(
    (day: Day, slot: PlannerSlot): SlotMeal[] => week?.slots[slotKey(day, slot)] ?? [],
    [week]
  );

  const save = useCallback(
    (day: Day, slot: PlannerSlot, meals: SlotMeal[]) => {
      if (week) setSlotMeals(week.id, day, slot, meals);
    },
    [setSlotMeals, week]
  );

  const getSlotMeals = useCallback(
    (day: Day, slot: PlannerSlot) => toPlanned(rawSlot(day, slot), getMeal),
    [getMeal, rawSlot]
  );

  const addMeal = useCallback(
    (day: Day, slot: PlannerSlot, mealNumber: number) => {
      const meals = rawSlot(day, slot);
      const existing = meals.findIndex((entry) => entry.mealNumber === mealNumber);
      if (existing >= 0) {
        save(
          day,
          slot,
          meals.map((entry, index) =>
            index === existing ? { ...entry, people: Math.min(entry.people + 1, MAX_PEOPLE) } : entry
          )
        );
      } else if (meals.length < MAX_MEALS_PER_SLOT) {
        save(day, slot, [...meals, { mealNumber, people: 1 }]);
      }
    },
    [rawSlot, save]
  );

  const replaceMeal = useCallback(
    (day: Day, slot: PlannerSlot, index: number, mealNumber: number) => {
      save(
        day,
        slot,
        rawSlot(day, slot).map((entry, position) => (position === index ? { ...entry, mealNumber } : entry))
      );
    },
    [rawSlot, save]
  );

  const removeMeal = useCallback(
    (day: Day, slot: PlannerSlot, index: number) => {
      save(
        day,
        slot,
        rawSlot(day, slot).filter((_, position) => position !== index)
      );
    },
    [rawSlot, save]
  );

  const setPeople = useCallback(
    (day: Day, slot: PlannerSlot, index: number, people: number) => {
      const clamped = Math.min(Math.max(Math.round(people), 1), MAX_PEOPLE);
      save(
        day,
        slot,
        rawSlot(day, slot).map((entry, position) => (position === index ? { ...entry, people: clamped } : entry))
      );
    },
    [rawSlot, save]
  );

  const canPlace = useCallback(
    (day: Day, slot: PlannerSlot, mealNumber: number) => {
      const meals = rawSlot(day, slot);
      return meals.some((entry) => entry.mealNumber === mealNumber) || meals.length < MAX_MEALS_PER_SLOT;
    },
    [rawSlot]
  );

  // Puts a copy of the meal in the target slot. If the meal is already there, the people counts add up.
  const placeCopy = useCallback(
    (from: MealPosition, to: SlotPosition) => {
      const entry = rawSlot(from.day, from.slot)[from.index];
      if (!entry || !canPlace(to.day, to.slot, entry.mealNumber)) return false;
      const target = rawSlot(to.day, to.slot);
      const existing = target.findIndex((candidate) => candidate.mealNumber === entry.mealNumber);
      save(
        to.day,
        to.slot,
        existing >= 0
          ? target.map((candidate, position) =>
              position === existing
                ? { ...candidate, people: Math.min(candidate.people + entry.people, MAX_PEOPLE) }
                : candidate
            )
          : [...target, { ...entry }]
      );
      return true;
    },
    [canPlace, rawSlot, save]
  );

  // Copying into the same slot does nothing (the − and + buttons change the people count).
  const copyMeal = useCallback(
    (from: MealPosition, to: SlotPosition) =>
      (from.day === to.day && from.slot === to.slot) || placeCopy(from, to),
    [placeCopy]
  );

  const moveMeal = useCallback(
    (from: MealPosition, to: SlotPosition) => {
      // Dropped back where it was: nothing to do.
      if (from.day === to.day && from.slot === to.slot) return true;
      if (!placeCopy(from, to)) return false;
      save(
        from.day,
        from.slot,
        rawSlot(from.day, from.slot).filter((_, position) => position !== from.index)
      );
      return true;
    },
    [placeCopy, rawSlot, save]
  );

  const summary = useMemo(() => summarizeWeek(week, getMeal), [getMeal, week]);

  return {
    ...summary,
    week,
    getSlotMeals,
    addMeal,
    replaceMeal,
    removeMeal,
    setPeople,
    canPlace,
    copyMeal,
    moveMeal,
  };
};
