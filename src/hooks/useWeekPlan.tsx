import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { Day, DAYS, Meal, PlannerSlot, PLANNER_SLOTS, getMealByNumber, mealFitsSlot } from '../data/meals';

const STORAGE_KEY = 'weekly-eats-week-plan-v1';

type SlotKey = `${Day}-${PlannerSlot}`;
type Picks = Partial<Record<SlotKey, number>>;

const slotKey = (day: Day, slot: PlannerSlot): SlotKey => `${day}-${slot}`;

// Load saved picks, dropping any that point to a missing meal or a meal that doesn't fit the slot.
const loadPicks = (): Picks => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const saved = parsed as Record<string, unknown>;
    const picks: Picks = {};
    DAYS.forEach((day) => {
      PLANNER_SLOTS.forEach((slot) => {
        const key = slotKey(day, slot);
        const mealNumber = saved[key];
        if (typeof mealNumber !== 'number') return;
        const meal = getMealByNumber(mealNumber);
        if (meal && mealFitsSlot(meal, slot)) picks[key] = mealNumber;
      });
    });
    return picks;
  } catch {
    return {};
  }
};

interface WeekPlanContextValue {
  getMeal: (day: Day, slot: PlannerSlot) => Meal | undefined;
  setMeal: (day: Day, slot: PlannerSlot, mealNumber: number) => void;
  removeMeal: (day: Day, slot: PlannerSlot) => void;
  /** Each planned meal once, even if it's in several slots. */
  plannedMeals: Meal[];
  /** Number of filled slots. */
  filledSlots: number;
  /** Protein from per-serving numbers only, counted once per filled slot. */
  weekProtein: number;
}

const WeekPlanContext = createContext<WeekPlanContextValue | null>(null);

export const WeekPlanProvider = ({ children }: { children: ReactNode }) => {
  const [picks, setPicks] = useState<Picks>(loadPicks);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(picks));
  }, [picks]);

  const getMeal = useCallback(
    (day: Day, slot: PlannerSlot) => {
      const mealNumber = picks[slotKey(day, slot)];
      return mealNumber === undefined ? undefined : getMealByNumber(mealNumber);
    },
    [picks]
  );

  const setMeal = useCallback((day: Day, slot: PlannerSlot, mealNumber: number) => {
    const meal = getMealByNumber(mealNumber);
    if (!meal || !mealFitsSlot(meal, slot)) return;
    setPicks((prev) => {
      const next = { ...prev };
      next[slotKey(day, slot)] = mealNumber;
      return next;
    });
  }, []);

  const removeMeal = useCallback((day: Day, slot: PlannerSlot) => {
    setPicks((prev) => {
      const next = { ...prev };
      delete next[slotKey(day, slot)];
      return next;
    });
  }, []);

  const value = useMemo<WeekPlanContextValue>(() => {
    const slotMeals = Object.values(picks)
      .map((mealNumber) => (mealNumber === undefined ? undefined : getMealByNumber(mealNumber)))
      .filter((meal): meal is Meal => meal !== undefined);

    const plannedMeals = Array.from(new Map(slotMeals.map((meal) => [meal.number, meal])).values()).sort(
      (a, b) => a.number - b.number
    );

    const protein = slotMeals.reduce(
      (sum, meal) => (meal.nutrition?.basis === 'per serving' ? sum + meal.nutrition.protein : sum),
      0
    );

    return {
      getMeal,
      setMeal,
      removeMeal,
      plannedMeals,
      filledSlots: slotMeals.length,
      weekProtein: Math.round(protein * 10) / 10,
    };
  }, [picks, getMeal, setMeal, removeMeal]);

  return <WeekPlanContext.Provider value={value}>{children}</WeekPlanContext.Provider>;
};

export const useWeekPlan = (): WeekPlanContextValue => {
  const context = useContext(WeekPlanContext);
  if (!context) throw new Error('useWeekPlan must be used inside WeekPlanProvider');
  return context;
};
