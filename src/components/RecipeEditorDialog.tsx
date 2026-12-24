// Create or edit one of your own recipes: name, type, links (IG reels or any site), ingredients, steps, notes, nutrition.
import { useEffect, useMemo, useRef, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Alert from '@mui/material/Alert';
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import InputAdornment from '@mui/material/InputAdornment';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LinkIcon from '@mui/icons-material/Link';
import { GROCERY_CATEGORIES, GROCERY_LIST, GroceryCategory } from '../data/grocery';
import { MEAL_TYPES, MealType } from '../data/meals';
import { UserRecipe, cleanUserRecipe, findListedName } from '../data/userRecipes';
import { useAppData } from '../hooks/useAppData';

interface RecipeEditorDialogProps {
  open: boolean;
  onClose: () => void;
  /** Leave out to make a new recipe. */
  recipe?: UserRecipe;
}

interface IngredientRow {
  key: number;
  name: string;
  amount: string;
  unit: string;
  note: string;
  category: GroceryCategory | '';
}

interface FormState {
  name: string;
  mealType: MealType;
  servings: string;
  cookTime: string;
  links: string[];
  ingredients: IngredientRow[];
  steps: string[];
  notes: string[];
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

const MASTER_NAMES: string[] = GROCERY_CATEGORIES.flatMap((category) => [...(GROCERY_LIST[category] as readonly string[])]);

const filterNames = createFilterOptions<string>({ limit: 30 });

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const numberText = (value?: number) => (value === undefined ? '' : String(value));

// "instagram.com/reel/..." becomes "https://instagram.com/reel/...".
const withScheme = (link: string) => {
  const trimmed = link.trim();
  return trimmed && !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
};

export const RecipeEditorDialog = ({ open, onClose, recipe }: RecipeEditorDialogProps) => {
  const { createRecipe, updateRecipe, customGroceryItems } = useAppData();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));
  const nextKey = useRef(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newRow = (fields: Partial<IngredientRow> = {}): IngredientRow => ({
    key: nextKey.current++,
    name: '',
    amount: '',
    unit: '',
    note: '',
    category: '',
    ...fields,
  });

  const toForm = (source?: UserRecipe): FormState => ({
    name: source?.name ?? '',
    mealType: source?.mealType ?? 'dinner',
    servings: source?.servings ?? '',
    cookTime: source?.cookTime ?? '',
    links: source && source.links.length > 0 ? [...source.links] : [''],
    ingredients:
      source && source.ingredients.length > 0
        ? source.ingredients.map((ingredient) =>
            newRow({
              name: ingredient.name,
              amount: ingredient.amount ?? '',
              unit: ingredient.unit ?? '',
              note: ingredient.note ?? '',
              category: ingredient.category ?? '',
            })
          )
        : [newRow()],
    steps: source && source.steps.length > 0 ? [...source.steps] : [''],
    notes: source ? [...source.notes] : [],
    calories: numberText(source?.nutrition?.calories),
    protein: numberText(source?.nutrition?.protein),
    carbs: numberText(source?.nutrition?.carbs),
    fat: numberText(source?.nutrition?.fat),
  });

  const [form, setForm] = useState<FormState>(() => toForm(recipe));

  // Start fresh each time the dialog opens. Only on open, so a background reload (like coming back
  // from Instagram after copying a link) doesn't wipe what you typed.
  useEffect(() => {
    if (open) {
      setForm(toForm(recipe));
      setError(null);
    }
  }, [open]);

  // Grocery list names plus new items from your other recipes.
  const nameOptions = useMemo(() => [...MASTER_NAMES, ...Array.from(customGroceryItems.keys())], [customGroceryItems]);

  // Your earlier new items by lowercase, so typing one again picks its heading for you.
  const customByLower = useMemo(
    () => new Map(Array.from(customGroceryItems.entries()).map(([name, category]) => [name.toLowerCase(), category])),
    [customGroceryItems]
  );

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [field]: value }));

  const setListItem = (field: 'links' | 'steps' | 'notes', index: number, value: string) =>
    setForm((current) => ({ ...current, [field]: current[field].map((entry, i) => (i === index ? value : entry)) }));

  const addListItem = (field: 'links' | 'steps' | 'notes') =>
    setForm((current) => ({ ...current, [field]: [...current[field], ''] }));

  const removeListItem = (field: 'links' | 'steps' | 'notes', index: number) =>
    setForm((current) => ({ ...current, [field]: current[field].filter((_, i) => i !== index) }));

  const updateRow = (key: number, fields: Partial<IngredientRow>) =>
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...fields };
        if (fields.name !== undefined && !next.category) {
          next.category = customByLower.get(fields.name.trim().toLowerCase()) ?? '';
        }
        return next;
      }),
    }));

  const removeRow = (key: number) =>
    setForm((current) => ({ ...current, ingredients: current.ingredients.filter((row) => row.key !== key) }));

  const addRow = () => setForm((current) => ({ ...current, ingredients: [...current.ingredients, newRow()] }));

  const handleClose = () => {
    if (!saving) onClose();
  };

  const handleSave = async () => {
    const cleaned = cleanUserRecipe({
      name: form.name,
      mealType: form.mealType,
      servings: form.servings,
      cookTime: form.cookTime,
      links: form.links.map(withScheme),
      ingredients: form.ingredients.map(({ key, category, ...rest }) => ({ ...rest, category: category || undefined })),
      steps: form.steps,
      notes: form.notes,
      nutrition: { calories: form.calories, protein: form.protein, carbs: form.carbs, fat: form.fat },
    });
    if ('error' in cleaned) {
      setError(cleaned.error);
      return;
    }

    if (recipe) {
      updateRecipe(recipe.number, cleaned.recipe);
      onClose();
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createRecipe(cleaned.recipe);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the recipe');
    } finally {
      setSaving(false);
    }
  };

  const sectionTitle = (title: string, hint?: string) => (
    <Box sx={{ mt: 3, mb: 1 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      )}
    </Box>
  );

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md" scroll="paper" fullScreen={isPhone}>
      <DialogTitle sx={{ pr: 6 }}>
        {recipe ? 'Edit recipe' : 'New recipe'}
        <IconButton onClick={handleClose} size="small" aria-label="close" sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' } }}>
          <TextField
            label="Name"
            required
            value={form.name}
            onChange={(event) => set('name', event.target.value)}
            autoFocus={!isPhone}
          />
          <TextField
            select
            label="Meal type"
            value={form.mealType}
            onChange={(event) => set('mealType', event.target.value as MealType)}
            helperText={form.mealType === 'side' ? "Sides don't go in the planner" : undefined}
          >
            {MEAL_TYPES.map((type) => (
              <MenuItem key={type} value={type}>
                {capitalize(type)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Servings"
            placeholder="e.g. 2"
            value={form.servings}
            onChange={(event) => set('servings', event.target.value)}
          />
          <TextField
            label="Cook time"
            placeholder="e.g. 25 min"
            value={form.cookTime}
            onChange={(event) => set('cookTime', event.target.value)}
          />
        </Box>

        {sectionTitle('Links', 'Instagram reels or any recipe page')}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {form.links.map((link, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="https://www.instagram.com/reel/..."
                value={link}
                onChange={(event) => setListItem('links', index, event.target.value)}
                inputProps={{ inputMode: 'url' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LinkIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <IconButton aria-label="remove link" onClick={() => removeListItem('links', index)}>
                <DeleteOutlineIcon />
              </IconButton>
            </Box>
          ))}
          <Button startIcon={<AddIcon />} onClick={() => addListItem('links')} sx={{ alignSelf: 'flex-start' }}>
            Add link
          </Button>
        </Box>

        {sectionTitle('Ingredients', 'Pick from your grocery list or type a new item. New items need a grocery heading.')}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {form.ingredients.map((row) => {
            const trimmed = row.name.trim();
            const isNew = trimmed !== '' && findListedName(trimmed) === null;
            return (
              <Paper key={row.key} variant="outlined" sx={{ p: 1.5 }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      flex: 1,
                      display: 'grid',
                      gap: 1,
                      gridTemplateColumns: { xs: '1fr 1fr', sm: '2fr 1fr 1fr 1.5fr' },
                    }}
                  >
                    <Autocomplete
                      freeSolo
                      options={nameOptions}
                      filterOptions={filterNames}
                      value={row.name || null}
                      inputValue={row.name}
                      onChange={(_, value) => updateRow(row.key, { name: value ?? '' })}
                      onInputChange={(_, value) => updateRow(row.key, { name: value })}
                      sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                      renderInput={(params) => <TextField {...params} size="small" label="Ingredient" />}
                    />
                    <TextField
                      size="small"
                      label="Amount"
                      placeholder="e.g. 200"
                      value={row.amount}
                      onChange={(event) => updateRow(row.key, { amount: event.target.value })}
                    />
                    <TextField
                      size="small"
                      label="Unit"
                      placeholder="g, cup, tbsp"
                      value={row.unit}
                      onChange={(event) => updateRow(row.key, { unit: event.target.value })}
                    />
                    <TextField
                      size="small"
                      label="Note"
                      placeholder="e.g. diced"
                      value={row.note}
                      onChange={(event) => updateRow(row.key, { note: event.target.value })}
                      sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                    />
                    {isNew && (
                      <TextField
                        select
                        size="small"
                        label="Grocery heading"
                        required
                        value={row.category}
                        onChange={(event) => updateRow(row.key, { category: event.target.value as GroceryCategory })}
                        helperText="New item. Where it goes on your grocery list."
                        sx={{ gridColumn: '1 / -1' }}
                      >
                        {GROCERY_CATEGORIES.map((category) => (
                          <MenuItem key={category} value={category}>
                            {category}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  </Box>
                  <IconButton aria-label="remove ingredient" onClick={() => removeRow(row.key)}>
                    <DeleteOutlineIcon />
                  </IconButton>
                </Box>
              </Paper>
            );
          })}
          <Button startIcon={<AddIcon />} onClick={addRow} sx={{ alignSelf: 'flex-start' }}>
            Add ingredient
          </Button>
        </Box>

        {sectionTitle('Steps')}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {form.steps.map((step, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <TextField
                fullWidth
                multiline
                minRows={1}
                size="small"
                label={`Step ${index + 1}`}
                value={step}
                onChange={(event) => setListItem('steps', index, event.target.value)}
              />
              <IconButton aria-label="remove step" onClick={() => removeListItem('steps', index)}>
                <DeleteOutlineIcon />
              </IconButton>
            </Box>
          ))}
          <Button startIcon={<AddIcon />} onClick={() => addListItem('steps')} sx={{ alignSelf: 'flex-start' }}>
            Add step
          </Button>
        </Box>

        {sectionTitle('Notes', 'Swaps, tips, anything you want to remember')}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {form.notes.map((note, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <TextField
                fullWidth
                multiline
                size="small"
                value={note}
                onChange={(event) => setListItem('notes', index, event.target.value)}
              />
              <IconButton aria-label="remove note" onClick={() => removeListItem('notes', index)}>
                <DeleteOutlineIcon />
              </IconButton>
            </Box>
          ))}
          <Button startIcon={<AddIcon />} onClick={() => addListItem('notes')} sx={{ alignSelf: 'flex-start' }}>
            Add note
          </Button>
        </Box>

        {sectionTitle('Nutrition per serving', 'Optional. Leave blank if you don\'t know.')}
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
          {(
            [
              ['calories', 'Calories', 'kcal'],
              ['protein', 'Protein', 'g'],
              ['carbs', 'Carbs', 'g'],
              ['fat', 'Fat', 'g'],
            ] as const
          ).map(([field, label, unit]) => (
            <TextField
              key={field}
              size="small"
              type="number"
              label={label}
              value={form[field]}
              onChange={(event) => set(field, event.target.value)}
              inputProps={{ min: 0, inputMode: 'decimal' }}
              InputProps={{ endAdornment: <InputAdornment position="end">{unit}</InputAdornment> }}
            />
          ))}
        </Box>
      </DialogContent>

      {error && (
        <Box sx={{ px: 3, pt: 1.5 }}>
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        </Box>
      )}

      <DialogActions sx={{ px: 3, py: 1.5, pb: isPhone ? 'calc(12px + env(safe-area-inset-bottom))' : 1.5 }}>
        <Button onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : recipe ? 'Save changes' : 'Create recipe'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
