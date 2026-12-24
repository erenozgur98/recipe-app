// Adds an item of the person's own to the grocery list, under a heading they pick.
import { useState } from 'react';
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
import { Store } from '../data/stores';
import { useAppData } from '../hooks/useAppData';

interface AddGroceryItemDialogProps {
  open: boolean;
  onClose: () => void;
  /** The store picked on the grocery page, if any. The new item can be marked for it. */
  store?: Store;
}

export const AddGroceryItemDialog = ({ open, onClose, store }: AddGroceryItemDialogProps) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
    {/* Mounted only while open, so the form starts empty each time. */}
    {open && <AddItemForm onClose={onClose} store={store} />}
  </Dialog>
);

const AddItemForm = ({ onClose, store }: { onClose: () => void; store?: Store }) => {
  const { addGroceryItem } = useAppData();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroceryCategory | ''>('');
  const [atStore, setAtStore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!category) {
      setError('Pick a heading');
      return;
    }
    const result = addGroceryItem(name, category, store && atStore ? store.id : undefined);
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
        <TextField
          autoFocus
          fullWidth
          size="small"
          label="Name"
          placeholder="e.g. paper towels"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          inputProps={{ maxLength: MAX_ITEM_NAME_LENGTH }}
          error={error !== null && error !== 'Pick a heading'}
          helperText={error !== 'Pick a heading' ? error : undefined}
          sx={{ mt: 1 }}
        />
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
        {store && (
          <FormControlLabel
            control={<Checkbox checked={atStore} onChange={(event) => setAtStore(event.target.checked)} />}
            label={`Get it at ${store.name}`}
          />
        )}
        <Typography variant="caption" color="text.secondary">
          Your items show in the Full list. To delete one, tap its store button.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!name.trim()}>
          Add
        </Button>
      </DialogActions>
    </Box>
  );
};
