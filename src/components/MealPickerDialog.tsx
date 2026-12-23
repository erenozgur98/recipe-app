import { useMemo, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import TextField from '@mui/material/TextField';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { Day, PlannerSlot, getMealsForSlot } from '../data/meals';

interface MealPickerDialogProps {
  open: boolean;
  day: Day | null;
  slot: PlannerSlot | null;
  currentMealNumber?: number;
  onPick: (mealNumber: number) => void;
  onClose: () => void;
}

export const MealPickerDialog = ({ open, day, slot, currentMealNumber, onPick, onClose }: MealPickerDialogProps) => {
  const [search, setSearch] = useState('');

  const options = useMemo(() => {
    if (!slot) return [];
    const query = search.trim().toLowerCase();
    return getMealsForSlot(slot).filter((meal) => !query || meal.name.toLowerCase().includes(query));
  }, [slot, search]);

  const handleClose = () => {
    setSearch('');
    onClose();
  };

  const handlePick = (mealNumber: number) => {
    setSearch('');
    onPick(mealNumber);
  };

  return (
    <Dialog open={open && !!slot && !!day} onClose={handleClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle sx={{ pr: 6 }}>
        Pick a {slot} for {day}
        <IconButton onClick={handleClose} size="small" aria-label="close" sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Search meals"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ mb: 1 }}
        />
        {options.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
            No meals match your search
          </Typography>
        ) : (
          <List dense>
            {options.map((meal) => {
              const { nutrition } = meal;
              const protein = nutrition
                ? `${nutrition.protein}g protein ${nutrition.basis}${nutrition.source === 'estimate' ? ' (est.)' : ''}`
                : 'No protein number';
              return (
                <ListItemButton
                  key={meal.id}
                  selected={meal.number === currentMealNumber}
                  onClick={() => handlePick(meal.number)}
                >
                  <ListItemText
                    primary={meal.name}
                    secondary={
                      <Box component="span">
                        {meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)} · {protein}
                      </Box>
                    }
                  />
                </ListItemButton>
              );
            })}
          </List>
        )}
      </DialogContent>
    </Dialog>
  );
};
