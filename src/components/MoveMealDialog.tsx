import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { DAYS, Day, Meal, PLANNER_SLOTS, PlannerSlot } from '../data/meals';
import { MAX_MEALS_PER_SLOT } from '../data/plan';
import { MealPosition, SlotPosition } from '../hooks/useWeekPlan';
import { useIsPhone } from './mobile';

interface MoveMealDialogProps {
  /** The meal to move or copy, and where it is now. Closed when null. */
  target: { meal: Meal; from: MealPosition } | null;
  canPlace: (day: Day, slot: PlannerSlot, mealNumber: number) => boolean;
  onMove: (from: MealPosition, to: SlotPosition) => void;
  onCopy: (from: MealPosition, to: SlotPosition) => void;
  onClose: () => void;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Moves or copies a planned meal to another day and slot in the same week. */
export const MoveMealDialog = ({ target, ...rest }: MoveMealDialogProps) => (
  <Dialog open={target !== null} onClose={rest.onClose} fullWidth maxWidth="xs">
    {/* Only mounted while open, so it starts on the meal's own day and slot each time. */}
    {target && <MoveMealForm meal={target.meal} from={target.from} {...rest} />}
  </Dialog>
);

interface MoveMealFormProps extends Omit<MoveMealDialogProps, 'target'> {
  meal: Meal;
  from: MealPosition;
}

const MoveMealForm = ({ meal, from, canPlace, onMove, onCopy, onClose }: MoveMealFormProps) => {
  const [day, setDay] = useState<Day>(from.day);
  const [slot, setSlot] = useState<PlannerSlot>(from.slot);
  // Phones: taller buttons, easier to tap.
  const toggleSize = useIsPhone() ? 'medium' : 'small';

  const sameSlot = day === from.day && slot === from.slot;
  const isFull = !sameSlot && !canPlace(day, slot, meal.number);
  const to = { day, slot };

  return (
    <>
      <DialogTitle>
        Move or copy
        <Typography variant="body2" color="text.secondary" component="span" sx={{ display: 'block' }}>
          {meal.name}, now on {from.day} {from.slot}
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ mt: 1 }}>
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

        <Typography variant="body2" color={isFull ? 'error' : 'text.secondary'}>
          {sameSlot
            ? 'That is where it is now. Pick another day or meal.'
            : isFull
              ? `${day} ${slot} already has ${MAX_MEALS_PER_SLOT} meals. Pick another slot.`
              : `To ${day} ${slot}.`}
        </Typography>
      </DialogContent>
      {/* Phones: three big buttons side by side */}
      <DialogActions sx={{ px: { xs: 2, sm: 1 }, pb: { xs: 2, sm: 1 } }}>
        <Button onClick={onClose} sx={{ flex: { xs: 1, sm: 'initial' } }}>
          Cancel
        </Button>
        <Button
          variant="outlined"
          disabled={sameSlot || isFull}
          onClick={() => onCopy(from, to)}
          sx={{ flex: { xs: 1, sm: 'initial' } }}
        >
          Copy
        </Button>
        <Button
          variant="contained"
          disabled={sameSlot || isFull}
          onClick={() => onMove(from, to)}
          sx={{ flex: { xs: 1, sm: 'initial' } }}
        >
          Move
        </Button>
      </DialogActions>
    </>
  );
};
