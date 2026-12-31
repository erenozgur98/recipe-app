import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { DAYS, Day, Meal, PLANNER_SLOTS, PlannerSlot } from '../data/meals';
import { MAX_MEALS_PER_SLOT } from '../data/plan';
import { useAppData } from '../hooks/useAppData';
import { useWeekPlan } from '../hooks/useWeekPlan';
import { useIsPhone } from './mobile';

interface AddToPlanDialogProps {
  meal: Meal;
  open: boolean;
  onClose: () => void;
  /** Called after the meal is added, with a short message like "Added to Monday lunch in Week 1". */
  onAdded: (message: string) => void;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// JS counts days from Sunday, DAYS starts on Monday.
const today = (): Day => DAYS[(new Date().getDay() + 6) % 7];

// Starts on the slot the meal is made for. Soups, sides and desserts start on lunch.
const startingSlot = (meal: Meal): PlannerSlot =>
  PLANNER_SLOTS.find((slot) => slot === meal.mealType) ?? 'lunch';

/** Picks a week, day and slot for a meal and adds it to the plan. Any meal can go in any slot. */
export const AddToPlanDialog = ({ meal, open, onClose, onAdded }: AddToPlanDialogProps) => {
  const { weeks, currentWeekId, setCurrentWeekId } = useAppData();

  const [weekId, setWeekId] = useState<string | null>(currentWeekId);
  const [day, setDay] = useState<Day>(today);
  const [slot, setSlot] = useState<PlannerSlot | null>(() => startingSlot(meal));
  const { week, getSlotMeals, addMeal } = useWeekPlan(weekId);
  // Phones: taller buttons, easier to tap.
  const toggleSize = useIsPhone() ? 'medium' : 'small';

  // Start fresh each time it opens.
  useEffect(() => {
    if (!open) return;
    setWeekId(currentWeekId);
    setDay(today());
    setSlot(startingSlot(meal));
  }, [open, currentWeekId, meal]);

  const slotMeals = slot ? getSlotMeals(day, slot) : [];
  const alreadyThere = slotMeals.some((entry) => entry.meal.number === meal.number);
  const slotIsFull = !alreadyThere && slotMeals.length >= MAX_MEALS_PER_SLOT;

  const handleAdd = () => {
    if (!week || !slot || slotIsFull) return;
    addMeal(day, slot, meal.number);
    setCurrentWeekId(week.id);
    onAdded(
      alreadyThere
        ? `Added one more person to ${day} ${slot} in ${week.name}`
        : `Added to ${day} ${slot} in ${week.name}`
    );
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Add to plan</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          select
          size="small"
          label="Week"
          value={weekId ?? ''}
          onChange={(event) => setWeekId(event.target.value)}
          sx={{ mt: 1 }}
        >
          {weeks.map((candidate) => (
            <MenuItem key={candidate.id} value={candidate.id}>
              {candidate.name}
            </MenuItem>
          ))}
        </TextField>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Day
          </Typography>
          <ToggleButtonGroup
            exclusive
            size={toggleSize}
            color="primary"
            value={day}
            onChange={(_, value: Day | null) => value && setDay(value)}
            sx={{ display: 'flex', '& .MuiToggleButton-root': { flex: 1, px: 0, textTransform: 'none' } }}
          >
            {DAYS.map((candidate) => (
              <ToggleButton key={candidate} value={candidate} aria-label={candidate}>
                {candidate.slice(0, 3)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Meal
          </Typography>
          <ToggleButtonGroup
            exclusive
            size={toggleSize}
            color="primary"
            value={slot}
            onChange={(_, value: PlannerSlot | null) => value && setSlot(value)}
            sx={{ display: 'flex', '& .MuiToggleButton-root': { flex: 1, textTransform: 'none' } }}
          >
            {PLANNER_SLOTS.map((candidate) => (
              <ToggleButton key={candidate} value={candidate}>
                {capitalize(candidate)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>

        <Typography variant="body2" color={slotIsFull ? 'error' : 'text.secondary'}>
          {slotIsFull
            ? `${day} ${slot} already has ${MAX_MEALS_PER_SLOT} meals. Pick another slot.`
            : alreadyThere
              ? `Already in ${day} ${slot}. Adding it again makes it for one more person.`
              : slotMeals.length > 0
                ? `Already in ${day} ${slot}: ${slotMeals.map((entry) => entry.meal.name).join(', ')}. This adds another meal.`
                : `${day} ${slot} is empty.`}
        </Typography>
      </DialogContent>
      {/* Phones: two big buttons side by side */}
      <DialogActions sx={{ px: { xs: 2, sm: 1 }, pb: { xs: 2, sm: 1 } }}>
        <Button onClick={onClose} sx={{ flex: { xs: 1, sm: 'initial' } }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleAdd}
          disabled={!week || !slot || slotIsFull}
          sx={{ flex: { xs: 1, sm: 'initial' } }}
        >
          Add
        </Button>
      </DialogActions>
    </Dialog>
  );
};
