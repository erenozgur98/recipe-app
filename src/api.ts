// Calls to the Worker API. Cloudflare Access handles sign-in, so requests only need the browser's cookies.
import { Day, PlannerSlot } from './data/meals';
import { SavedWeek, SlotMeal, WeekPicks } from './data/plan';
import { UserRecipe, UserRecipeInput } from './data/userRecipes';
import { Store } from './data/stores';
import { OwnGroceryItem } from './data/groceryItems';
import { GroceryCategory } from './data/grocery';
import { PantryEntry } from './data/pantry';

export interface ServerState {
  email: string;
  weeks: SavedWeek[];
  recipes: UserRecipe[];
  stores: Store[];
  groceryItems: OwnGroceryItem[];
  pantry: PantryEntry[];
}

export interface StoreSettings {
  showCategories?: boolean;
  order?: string[];
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // An expired Access login can come back as a sign-in page instead of JSON.
  const isJson = response.headers.get('Content-Type')?.includes('application/json');
  if (!isJson) throw new ApiError(response.status, 'Signed out');
  const data = await response.json();
  if (!response.ok) {
    // The Worker explains rejected input, like "Pick a grocery heading for ...".
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }
  return data as T;
};

const segment = encodeURIComponent;
const weekPath = (weekId: string) => `/weeks/${segment(weekId)}`;

export const api = {
  getState: () => request<ServerState>('GET', '/state'),

  createWeek: (id: string, name: string, copyFrom?: string) =>
    request<unknown>('POST', '/weeks', { id, name, copyFrom }),

  renameWeek: (weekId: string, name: string) => request<unknown>('PATCH', weekPath(weekId), { name }),

  deleteWeek: (weekId: string) => request<unknown>('DELETE', weekPath(weekId)),

  setSlotMeals: (weekId: string, day: Day, slot: PlannerSlot, meals: SlotMeal[]) =>
    request<unknown>('PUT', `${weekPath(weekId)}/slots/${segment(day)}/${segment(slot)}`, { meals }),

  checkItem: (weekId: string, item: string) => request<unknown>('PUT', `${weekPath(weekId)}/grocery/${segment(item)}`),

  uncheckItem: (weekId: string, item: string) =>
    request<unknown>('DELETE', `${weekPath(weekId)}/grocery/${segment(item)}`),

  checkItems: (weekId: string, items: string[]) => request<unknown>('POST', `${weekPath(weekId)}/grocery`, { items }),

  clearChecked: (weekId: string) => request<unknown>('DELETE', `${weekPath(weekId)}/grocery`),

  addWeekItem: (weekId: string, item: string) => request<unknown>('PUT', `${weekPath(weekId)}/items/${segment(item)}`),

  removeWeekItem: (weekId: string, item: string) =>
    request<unknown>('DELETE', `${weekPath(weekId)}/items/${segment(item)}`),

  createRecipe: (recipe: UserRecipeInput) => request<{ number: number }>('POST', '/recipes', { recipe }),

  updateRecipe: (number: number, recipe: UserRecipeInput) =>
    request<unknown>('PUT', `/recipes/${number}`, { recipe }),

  deleteRecipe: (number: number) => request<unknown>('DELETE', `/recipes/${number}`),

  createStore: (id: string, name: string) => request<unknown>('POST', '/stores', { id, name }),

  renameStore: (storeId: string, name: string) => request<unknown>('PATCH', `/stores/${segment(storeId)}`, { name }),

  updateStoreSettings: (storeId: string, settings: StoreSettings) =>
    request<unknown>('PATCH', `/stores/${segment(storeId)}`, settings),

  deleteStore: (storeId: string) => request<unknown>('DELETE', `/stores/${segment(storeId)}`),

  addGroceryItem: (name: string, category: GroceryCategory) =>
    request<{ name: string }>('POST', '/grocery-items', { name, category }),

  deleteGroceryItem: (name: string) => request<unknown>('DELETE', `/grocery-items/${segment(name)}`),

  setPantry: (entries: PantryEntry[]) => request<unknown>('PUT', '/pantry', { entries }),

  addStoreItem: (storeId: string, item: string) =>
    request<unknown>('PUT', `/stores/${segment(storeId)}/items/${segment(item)}`),

  removeStoreItem: (storeId: string, item: string) =>
    request<unknown>('DELETE', `/stores/${segment(storeId)}/items/${segment(item)}`),

  importLocalData: (week: WeekPicks, checked: string[]) =>
    request<{ imported: boolean; state: ServerState }>('POST', '/import', { week, checked }),
};
