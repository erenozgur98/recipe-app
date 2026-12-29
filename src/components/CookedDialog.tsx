// "Cooked it": pick which of a meal's ingredients you used up. Those go to Out in the pantry,
// which puts them on the grocery list. Staples start unticked.
import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { Meal } from '../data/meals';
import { getMealItems } from '../data/pantry';
import { useAppData } from '../hooks/useAppData';

interface CookedDialogProps {
  meal: Meal | null;
  open: boolean;
  onClose: () => void;
}

export const CookedDialog = ({ meal, open, onClose }: CookedDialogProps) => (
  <Dialog open={open && meal !== null} onClose={onClose} fullWidth maxWidth="xs" scroll="paper">
    {/* Mounted only while open, so the ticks start fresh each time. */}
    {open && meal && <CookedForm meal={meal} onClose={onClose} />}
  </Dialog>
);

const CookedForm = ({ meal, onClose }: { meal: Meal; onClose: () => void }) => {
  const { pantry, setPantryStatus } = useAppData();
  const items = getMealItems(meal.ingredients);
  const [usedUp, setUsedUp] = useState<Set<string>>(
    () => new Set(items.filter((item) => !pantry.get(item)?.staple))
  );

  const toggle = (item: string) =>
    setUsedUp((prev) => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });

  const save = () => {
    setPantryStatus(Array.from(usedUp), 'out');
    onClose();
  };

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        Cooked {meal.name}
        <Typography variant="body2" component="span" color="text.secondary" sx={{ display: 'block' }}>
          Tick what you used up. It goes to Out in your pantry and onto your grocery list.
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {items.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <Typography color="text.secondary">This recipe has no grocery items.</Typography>
          </Box>
        ) : (
          <List dense disablePadding>
            {items.map((item) => (
              <ListItem key={item} disablePadding>
                <ListItemButton onClick={() => toggle(item)} sx={{ py: { xs: 0.75, sm: 0.25 } }}>
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Checkbox edge="start" checked={usedUp.has(item)} tabIndex={-1} disableRipple />
                  </ListItemIcon>
                  <ListItemText
                    primary={item}
                    secondary={pantry.get(item)?.staple ? 'Staple' : undefined}
                    primaryTypographyProps={{ sx: { fontSize: { xs: '1rem', sm: undefined } } }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        <Box>
          <Button onClick={() => setUsedUp(new Set())} disabled={usedUp.size === 0}>
            None
          </Button>
          <Button onClick={() => setUsedUp(new Set(items))} disabled={usedUp.size === items.length}>
            All
          </Button>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" onClick={save}>
            Save
          </Button>
        </Box>
      </DialogActions>
    </>
  );
};
