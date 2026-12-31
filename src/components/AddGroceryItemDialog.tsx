// Adds an item to a week's grocery list: one already on the full list, or a new one of the person's own under a
// heading they pick.
import { useMemo, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { GROCERY_CATEGORIES, GroceryCategory } from '../data/grocery';
import { MAX_ITEM_NAME_LENGTH } from '../data/groceryItems';
import { MAX_WEEK_ITEMS, SavedWeek } from '../data/plan';
import { Store } from '../data/stores';
import { useAppData } from '../hooks/useAppData';
import { ListedItem, getUsualOrder } from '../hooks/useGroceryList';

interface AddGroceryItemDialogProps {
  open: boolean;
  onClose: () => void;
  /** The store picked on the grocery page, if any. The item can be marked for it. */
  store?: Store;
  /** The week the grocery page shows. The item can go on its list. */
  week?: SavedWeek;
  /** Tick "Add to this week" to start with (on in the Planned meals view). */
  addToWeekByDefault: boolean;
}

export const AddGroceryItemDialog = ({ open, onClose, ...rest }: AddGroceryItemDialogProps) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
    {/* Mounted only while open, so the form starts empty each time. */}
    {open && <AddItemForm onClose={onClose} {...rest} />}
  </Dialog>
);

const AddItemForm = ({ onClose, store, week, addToWeekByDefault }: Omit<AddGroceryItemDialogProps, 'open'>) => {
  const { addGroceryItem, customGroceryItems, setItemInStore, setWeekItem } = useAppData();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroceryCategory | ''>('');
  const [atStore, setAtStore] = useState(true);
  const [toWeek, setToWeek] = useState(addToWeekByDefault && !!week);
  const [error, setError] = useState<string | null>(null);

  // Every item on the full list, to pick from as you type.
  const listed = useMemo(() => getUsualOrder(customGroceryItems), [customGroceryItems]);
  const trimmed = name.trim().replace(/\s+/g, ' ');
  // The item already on the list with this name, if any (any capitalization).
  const existing: ListedItem | undefined = listed.find(
    (item) => item.name.toLowerCase() === trimmed.toLowerCase()
  );
  const alreadyOnWeek = !!existing && !!week?.items.includes(existing.name);
  const weekIsFull = !!week && week.items.length >= MAX_WEEK_ITEMS;
  const addingToWeek = toWeek && !!week && !alreadyOnWeek && !weekIsFull;

  const submit = () => {
    if (!trimmed) return;
    if (existing) {
      const markStore = !!store && atStore && !store.items.includes(existing.name);
      if (!addingToWeek && !markStore) {
        setError(
          alreadyOnWeek
            ? `"${existing.name}" is already on ${week?.name}'s list`
            : `"${existing.name}" is already on the full list. Tick the box to add it to ${week?.name ?? 'a week'}.`
        );
        return;
      }
      if (addingToWeek && week) setWeekItem(week.id, existing.name, true);
      if (markStore && store) setItemInStore(store.id, existing.name, true);
      onClose();
      return;
    }
    if (!category) {
      setError('Pick a heading');
      return;
    }
    const result = addGroceryItem(trimmed, category, {
      storeId: store && atStore ? store.id : undefined,
      weekId: addingToWeek && week ? week.id : undefined,
    });
    if ('error' in result) {
      setError(result.error);
      return;
    }
    onClose();
  };

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogTitle>Add an item</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Autocomplete
          freeSolo
          options={listed.map((item) => item.name)}
          inputValue={name}
          onInputChange={(_, value) => {
            setName(value);
            setError(null);
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              fullWidth
              size="small"
              label="Name"
              placeholder="e.g. milk or paper towels"
              inputProps={{ ...params.inputProps, maxLength: MAX_ITEM_NAME_LENGTH }}
              error={error !== null && error !== 'Pick a heading'}
              helperText={
                error !== null && error !== 'Pick a heading'
                  ? error
                  : existing
                    ? `On the full list under ${existing.category}`
                    : trimmed
                      ? 'New item'
                      : undefined
              }
              sx={{ mt: 1 }}
            />
          )}
        />
        {/* Items already on the list keep their heading. */}
        {!existing && (
          <TextField
            select
            fullWidth
            size="small"
            label="Heading"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as GroceryCategory);
              setError(null);
            }}
            error={error === 'Pick a heading'}
            helperText={error === 'Pick a heading' ? error : undefined}
          >
            {GROCERY_CATEGORIES.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        )}
        {week && (
          <Box>
            <FormControlLabel
              control={
                <Checkbox
                  checked={toWeek && !alreadyOnWeek}
                  disabled={alreadyOnWeek || weekIsFull}
                  onChange={(event) => setToWeek(event.target.checked)}
                />
              }
              label={`Add to ${week.name}'s list`}
            />
            {(alreadyOnWeek || weekIsFull) && (
              <Typography variant="caption" color="text.secondary" component="p">
                {alreadyOnWeek
                  ? `Already on ${week.name}'s list.`
                  : `${week.name} already has ${MAX_WEEK_ITEMS} added items.`}
              </Typography>
            )}
          </Box>
        )}
        {store && (
          <FormControlLabel
            control={<Checkbox checked={atStore} onChange={(event) => setAtStore(event.target.checked)} />}
            label={`Get it at ${store.name}`}
          />
        )}
        <Typography variant="caption" color="text.secondary">
          Items added to a week show in its Planned meals list. To take one off, or delete an item you made, tap its
          store button.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!trimmed}>
          Add
        </Button>
      </DialogActions>
    </Box>
  );
};
