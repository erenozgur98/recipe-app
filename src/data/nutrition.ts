// Nutrition per meal, matched by recipe `number`. `name` is only there to double check the match.
// calories is kcal; protein, carbs, fat, fiber are grams.
export type NutritionBasis = 'per serving' | 'whole recipe';
// reel: the reel stated it. recipe: the recipe page stated it. estimate: worked out from the ingredients.
export type NutritionSource = 'reel' | 'recipe' | 'estimate';

export interface Nutrition {
  number: number;
  name: string;
  basis: NutritionBasis;
  source: NutritionSource;
  servings?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  note?: string;
}

export const nutrition: Nutrition[] = [
  { number: 1, name: 'Blueberry baked oats with chia jam', basis: 'per serving', source: 'reel', calories: 472, protein: 39, carbs: 63, fat: 6, fiber: 9, note: 'From the original recipe with dairy' },
  { number: 2, name: 'Mini banana pancakes', basis: 'whole recipe', source: 'estimate', calories: 800, protein: 17, carbs: 168, fat: 8, fiber: 9, note: 'Without frying oil and toppings' },
  { number: 3, name: 'Chocolate chia pudding', basis: 'per serving', source: 'estimate', calories: 300, protein: 7, carbs: 48, fat: 11, fiber: 13 },
  { number: 6, name: 'Oat-and-egg sandwich wrap', basis: 'whole recipe', source: 'reel', calories: 485, protein: 28, carbs: 38, fat: 24, note: 'From the original recipe with dairy' },
  { number: 7, name: 'Sweet potato protein pancakes', basis: 'per serving', source: 'reel', calories: 455, protein: 26, carbs: 45, fat: 20 },
  { number: 8, name: 'High-protein breakfast casserole', basis: 'per serving', source: 'reel', calories: 461, protein: 40, carbs: 31, fat: 19, note: 'From the original recipe with dairy' },
  { number: 10, name: 'Meal-prep frittata', basis: 'per serving', source: 'estimate', calories: 320, protein: 29, carbs: 6, fat: 19, fiber: 1, note: 'Uses regular cottage cheese, as in the original recipe' },
  { number: 13, name: 'Crepioca wrap', basis: 'per serving', source: 'reel', calories: 80, protein: 6 },
  { number: 14, name: 'Sweet chili chicken crispy rice salad', basis: 'per serving', source: 'reel', calories: 551, protein: 40.5, carbs: 61, fat: 18.6, note: 'From the original recipe with dairy' },
  { number: 19, name: 'Lemon garlic parmesan chicken sheet pan', basis: 'per serving', source: 'reel', calories: 410, protein: 44, carbs: 29, fat: 12, note: 'From the original recipe with dairy' },
  { number: 26, name: 'Red lentil pizza with chicken', basis: 'whole recipe', source: 'reel', calories: 605, protein: 54, carbs: 63, fat: 11, note: 'From the original recipe with dairy' },
  { number: 27, name: 'Loaded taco sweet potato bake', basis: 'per serving', source: 'reel', calories: 490, protein: 46, carbs: 46, fat: 13, note: 'From the original recipe with dairy' },
  { number: 30, name: 'Sesame tofu slaw', basis: 'whole recipe', source: 'estimate', calories: 1400, protein: 60, carbs: 76, fat: 106, fiber: 22, note: 'Without sesame seeds and pan oil' },
  { number: 31, name: 'Chicken shawarma rice bake', basis: 'per serving', source: 'reel', calories: 500, protein: 52, carbs: 40, fat: 11, note: 'From the original recipe with dairy' },
  { number: 32, name: 'Bolognese potato bake', basis: 'per serving', source: 'reel', calories: 553, protein: 48, carbs: 37, fat: 24, note: 'From the original recipe with dairy' },
  { number: 34, name: 'Charred lemongrass chicken with edamame rice', basis: 'whole recipe', source: 'estimate', calories: 3220, protein: 260, carbs: 405, fat: 58, fiber: 25, note: 'Without the optional sauce' },
  { number: 35, name: 'One-pan chicken leg quarters', basis: 'whole recipe', source: 'estimate', calories: 2380, protein: 121, carbs: 210, fat: 122, fiber: 22, note: 'Without the oil on the vegetables' },
  { number: 36, name: 'Crispy beef stir-fry', basis: 'whole recipe', source: 'estimate', calories: 1610, protein: 205, carbs: 83, fat: 47, fiber: 11, note: 'Without rice and frying oil' },
  { number: 46, name: 'Crispy rice sushi salad with salmon', basis: 'per serving', source: 'reel', calories: 500, protein: 30 },
  { number: 55, name: 'Pizza omelette chicken wrap', basis: 'per serving', source: 'reel', servings: '1', calories: 600, protein: 75, carbs: 25, fat: 20, note: 'From the original recipe with dairy' },
  { number: 59, name: 'Chicken-crust pizza', basis: 'whole recipe', source: 'reel', calories: 1463, protein: 150, carbs: 18, fat: 86, note: 'From the original recipe with dairy' },
  { number: 61, name: 'Cheesy chicken fajita burritos', basis: 'per serving', source: 'reel', calories: 445, protein: 42, carbs: 35, fat: 16, note: 'From the original recipe with dairy' },
  { number: 68, name: 'Antioxidant Crunch Salad', basis: 'whole recipe', source: 'estimate', calories: 1470, protein: 51, carbs: 164, fat: 78, fiber: 37, note: 'Without the roasting oil' },
  { number: 75, name: 'Summer vegetable salad', basis: 'whole recipe', source: 'estimate', calories: 770, protein: 11, carbs: 88, fat: 48, fiber: 15 },
  { number: 77, name: 'Rainbow fruit salad', basis: 'whole recipe', source: 'estimate', calories: 1320, protein: 21, carbs: 324, fat: 10, fiber: 54, note: 'Without honey' },
  { number: 80, name: 'Chili crunch butternut squash soup', basis: 'whole recipe', source: 'estimate', calories: 1370, protein: 27, carbs: 206, fat: 62, fiber: 39 },
  { number: 81, name: 'Beet and carrot salad', basis: 'whole recipe', source: 'estimate', calories: 530, protein: 13, carbs: 52, fat: 34, fiber: 15, note: 'Without dressing' },
  { number: 82, name: 'Blueberry chia jam', basis: 'whole recipe', source: 'estimate', calories: 350, protein: 7, carbs: 63, fat: 10, fiber: 19 },
  { number: 83, name: 'Raspberry chia jam', basis: 'whole recipe', source: 'reel', calories: 111, protein: 4, carbs: 23, fat: 3, fiber: 10, note: 'Looks too low for the ingredients. They add up to about 350 kcal for the jar' },
  { number: 85, name: 'Cream of broccoli soup', basis: 'whole recipe', source: 'estimate', calories: 1270, protein: 36, carbs: 151, fat: 69, fiber: 30 },
  { number: 86, name: 'Roasted garlic red pepper soup', basis: 'whole recipe', source: 'estimate', calories: 1020, protein: 29, carbs: 147, fat: 46, fiber: 35 },
  { number: 97, name: 'Roasted carrot and chickpea soup', basis: 'per serving', source: 'reel', servings: '4', calories: 274, protein: 22, fiber: 9, note: 'Protein looks high for carrots and chickpeas. The reel may use something not listed' },
  { number: 103, name: 'Fiber & Glow Protein Soup', basis: 'per serving', source: 'reel', servings: '4', calories: 317, protein: 24, note: 'From the original recipe with dairy' },
  { number: 108, name: 'Crispy baked tofu', basis: 'per serving', source: 'estimate', calories: 120, protein: 10, carbs: 3, fat: 9, fiber: 1 },
  { number: 109, name: 'Veggie tofu scramble', basis: 'per serving', source: 'recipe', calories: 120, protein: 12, carbs: 7, fat: 7, fiber: 2 },
  { number: 110, name: 'Beef mapo tofu', basis: 'per serving', source: 'recipe', calories: 639, protein: 28.4, carbs: 14.2, fat: 53.7, note: 'Probably without the rice' },
];

export const nutritionByNumber = new Map<number, Nutrition>(nutrition.map((n) => [n.number, n]));
