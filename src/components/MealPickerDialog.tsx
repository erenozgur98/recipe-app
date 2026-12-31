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
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import { Day, PlannerSlot } from '../data/meals';
import { useAppData } from '../hooks/useAppData';
import { getMealTypeColor } from '../theme';
import { useIsPhone } from './mobile';

interface MealPickerDialogProps {
  open: boolean;
  day: Day | null;
  slot: PlannerSlot | null;
  currentMealNumber?: number;
  onPick: (mealNumber: number) => void;
  onClose: () => void;
}

export const MealPickerDialog = ({ open, day, slot, currentMealNumber, onPick, onClose }: MealPickerDialogProps) => {
  const { allMeals } = useAppData();
  const [search, setSearch] = useState('');
  // Full screen on phones, so the list has room and the close button stays at the top.
  const isPhone = useIsPhone();

  // Every meal can go in any slot. Meals made for this slot come first, then the rest.
  const options = useMemo(() => {
    if (!slot) return [];
    const query = search.trim().toLowerCase();
    const matches = allMeals.filter((meal) => !query || meal.name.toLowerCase().includes(query));
    return [
      ...matches.filter((meal) => meal.mealType === slot),
      ...matches.filter((meal) => meal.mealType !== slot),
    ];
  }, [allMeals, slot, search]);

  const handleClose = () => {
    setSearch('');
    onClose();
  };

  const handlePick = (mealNumber: number) => {
    setSearch('');
    onPick(mealNumber);
  };

  return (
    <Dialog
      open={open && !!slot && !!day}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      fullScreen={isPhone}
    >
      <DialogTitle
        sx={(theme) => ({
          pr: 6,
          // Phones: clear of the notch, and a smaller title.
          [theme.breakpoints.down('sm')]: {
            pt: 'calc(16px + env(safe-area-inset-top))',
            fontSize: '1.1rem',
          },
        })}
      >
        Pick a {slot} for {day}
        <IconButton
          onClick={handleClose}
          size={isPhone ? 'medium' : 'small'}
          aria-label="close"
          sx={{ position: 'absolute', right: 12, top: { xs: 'calc(10px + env(safe-area-inset-top))', sm: 12 } }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      {/* Phones: the search stays put above the list while it scrolls */}
      {isPhone && (
        <Box sx={{ px: 2, pb: 1.5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search meals"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Box>
      )}
      <DialogContent dividers sx={{ px: { xs: 1, sm: 3 }, pb: { xs: 'calc(8px + env(safe-area-inset-bottom))', sm: 2 } }}>
        {!isPhone && (
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="Search meals"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ mb: 1 }}
          />
        )}
        {options.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
            No meals match your search
          </Typography>
        ) : (
          <List dense={!isPhone}>
            {options.map((meal) => {
              const { nutrition } = meal;
              const protein = nutrition?.protein !== undefined
                ? `${nutrition.protein}g protein ${nutrition.basis}${nutrition.source === 'estimate' ? ' (est.)' : ''}`
                : 'No protein number';
              return (
                <ListItemButton
                  key={meal.id}
                  selected={meal.number === currentMealNumber}
                  onClick={() => handlePick(meal.number)}
                  sx={
                    isPhone
                      ? {
                          borderRadius: 2,
                          // A thin meal type color stripe, like the recipe rows.
                          borderLeft: 4,
                          borderLeftColor: (theme) => getMealTypeColor(theme, meal.mealType),
                          mb: 0.5,
                        }
                      : undefined
                  }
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
