import { Fragment, useState } from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Badge from '@mui/material/Badge';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import { DAYS, Day, Meal, PlannerSlot, PLANNER_SLOTS, TOTAL_WEEK_SLOTS } from '../data/meals';
import { MealCard } from '../components/MealCard';
import { MealDetailModal } from '../components/MealDetailModal';
import { MealPickerDialog } from '../components/MealPickerDialog';
import { useWeekPlan } from '../hooks/useWeekPlan';
import { getMealTypeColor } from '../theme';

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 1400,
  margin: '0 auto',
}));

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing(3),
  flexWrap: 'wrap',
  gap: theme.spacing(2),
}));

const ProteinBadge = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  backgroundColor: theme.palette.primary.main,
  color: '#fff',
  padding: theme.spacing(1, 2),
  borderRadius: theme.shape.borderRadius,
  fontWeight: 600,
}));

const WeekSelectorContainer = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

const WeekCard = styled(Card)<{ selected?: boolean }>(({ theme, selected }) => ({
  height: '100%',
  transition: 'all 0.2s ease-in-out',
  border: selected ? `3px solid ${theme.palette.primary.main}` : '3px solid transparent',
  backgroundColor: selected ? theme.palette.primary.main + '10' : theme.palette.background.paper,
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: theme.shadows[8],
  },
}));

const WeekCardContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2.5),
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
}));

const WeekNumber = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(1),
}));

const PlannerGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'auto repeat(7, 1fr)',
  gap: theme.spacing(1),
  overflowX: 'auto',
  paddingBottom: theme.spacing(2),
  [theme.breakpoints.down('lg')]: {
    gridTemplateColumns: 'auto repeat(7, minmax(140px, 1fr))',
  },
}));

const DayHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5),
  backgroundColor: theme.palette.primary.main,
  color: '#fff',
  borderRadius: theme.shape.borderRadius,
  textAlign: 'center',
  fontWeight: 600,
  fontSize: '0.875rem',
}));

const MealTypeLabel = styled(Box)<{ mealtype: PlannerSlot }>(({ theme, mealtype }) => {
  return {
    padding: theme.spacing(1.5),
    backgroundColor: getMealTypeColor(theme, mealtype),
    color: '#fff',
    borderRadius: theme.shape.borderRadius,
    textAlign: 'center',
    fontWeight: 600,
    fontSize: '0.875rem',
    writingMode: 'vertical-rl',
    textOrientation: 'mixed',
    transform: 'rotate(180deg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
    [theme.breakpoints.down('md')]: {
      writingMode: 'horizontal-tb',
      transform: 'none',
      minHeight: 'auto',
      padding: theme.spacing(1),
    },
  };
});

const MealCell = styled(Box)(({ theme }) => ({
  minHeight: 150,
  [theme.breakpoints.down('md')]: {
    minHeight: 120,
  },
}));

const EmptyHeader = styled(Box)({
  // Empty cell for the top-left corner
});

const EmptySlot = styled(ButtonBase)(({ theme }) => ({
  width: '100%',
  height: '100%',
  minHeight: 120,
  border: `2px dashed ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(0.5),
  color: theme.palette.text.disabled,
  fontSize: '0.8rem',
  padding: theme.spacing(1),
  transition: 'border-color 0.2s ease, color 0.2s ease',
  '&:hover': {
    borderColor: theme.palette.primary.main,
    color: theme.palette.primary.main,
  },
}));

const SlotActions = styled(Box)({
  display: 'flex',
  justifyContent: 'flex-end',
});

export const WeeklyPlanner = () => {
  const { getMeal, setMeal, removeMeal, filledSlots, weekProtein } = useWeekPlan();
  const [showWeek, setShowWeek] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<{ day: Day; slot: PlannerSlot } | null>(null);

  const handleMealClick = (meal: Meal) => {
    setSelectedMeal(meal);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedMeal(null);
  };

  const openPicker = (day: Day, slot: PlannerSlot) => {
    setPickerTarget({ day, slot });
  };

  const closePicker = () => {
    setPickerTarget(null);
  };

  const handlePick = (mealNumber: number) => {
    if (pickerTarget) {
      setMeal(pickerTarget.day, pickerTarget.slot, mealNumber);
    }
    setPickerTarget(null);
  };

  const renderSlot = (day: Day, slot: PlannerSlot) => {
    const meal = getMeal(day, slot);
    if (!meal) {
      return (
        <EmptySlot onClick={() => openPicker(day, slot)} aria-label={`Add ${slot} for ${day}`}>
          <AddIcon sx={{ fontSize: 18 }} />
          Add {slot}
        </EmptySlot>
      );
    }
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Box sx={{ flexGrow: 1 }}>
          <MealCard meal={meal} onClick={() => handleMealClick(meal)} compact />
        </Box>
        <SlotActions>
          <Tooltip title="Change" arrow>
            <IconButton size="small" onClick={() => openPicker(day, slot)} aria-label={`Change ${slot} for ${day}`}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remove" arrow>
            <IconButton
              size="small"
              color="error"
              onClick={() => removeMeal(day, slot)}
              aria-label={`Remove ${slot} for ${day}`}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </SlotActions>
      </Box>
    );
  };

  // Week Selection View
  if (!showWeek) {
    return (
      <PageContainer>
        <Header>
          <Box>
            <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarMonthIcon sx={{ fontSize: 40 }} />
              Weekly Meal Plans
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Choose a week to view your meal plan
            </Typography>
          </Box>
        </Header>

        <WeekSelectorContainer>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <WeekCard>
                <CardActionArea onClick={() => setShowWeek(true)} sx={{ height: '100%' }}>
                  <WeekCardContent>
                    <WeekNumber>
                      <CalendarMonthIcon color="primary" />
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Week 1
                      </Typography>
                    </WeekNumber>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'primary.main', mb: 1 }}>
                      Your plan
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                      {filledSlots === 0 ? 'No meals picked yet' : 'Click to view or change your meals'}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip
                        icon={<FitnessCenterIcon />}
                        label={`${weekProtein}g protein`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                      <Chip label={`${filledSlots}/${TOTAL_WEEK_SLOTS} meals`} size="small" variant="outlined" />
                    </Box>
                  </WeekCardContent>
                </CardActionArea>
              </WeekCard>
            </Grid>
          </Grid>
        </WeekSelectorContainer>

        <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
            About These Meal Plans
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Each week has 21 slots: breakfast, lunch, and dinner for 7 days. Click an empty slot
            to pick a meal. Soups can go in a lunch or dinner slot. Your picks are saved in this
            browser. The weekly protein total only counts meals with per-serving protein numbers.
          </Typography>
        </Box>
      </PageContainer>
    );
  }

  // Week Plan Detail View
  return (
    <PageContainer>
      <Header>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => setShowWeek(false)} sx={{ mb: 1 }}>
            Back to All Weeks
          </Button>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700 }}>
            Week 1: Your plan
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {filledSlots}/{TOTAL_WEEK_SLOTS} meals planned
          </Typography>
        </Box>
        <Tooltip title="Total protein for the week, from meals with per-serving numbers only" arrow>
          <Badge badgeContent="Weekly" color="secondary" sx={{ '& .MuiBadge-badge': { top: -5, right: -10 } }}>
            <ProteinBadge>
              <FitnessCenterIcon />
              <span>{weekProtein}g Protein</span>
            </ProteinBadge>
          </Badge>
        </Tooltip>
      </Header>

      {filledSlots === 0 && (
        <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="body2" color="text.secondary">
            No meals planned for this week yet. Click an empty slot to pick a meal.
          </Typography>
        </Box>
      )}

      {/* Mobile View - Stacked Layout */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {DAYS.map((day) => (
          <Box key={day} sx={{ mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>
              {day}
            </Typography>
            <Grid container spacing={2}>
              {PLANNER_SLOTS.map((slot) => (
                <Grid item xs={12} sm={4} key={slot}>
                  {renderSlot(day, slot)}
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </Box>

      {/* Desktop View - Grid Layout */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <PlannerGrid>
          {/* Header Row */}
          <EmptyHeader />
          {DAYS.map((day) => (
            <DayHeader key={day}>{day}</DayHeader>
          ))}

          {/* Meal Rows */}
          {PLANNER_SLOTS.map((slot) => (
            <Fragment key={slot}>
              <MealTypeLabel mealtype={slot}>{slot.charAt(0).toUpperCase() + slot.slice(1)}</MealTypeLabel>
              {DAYS.map((day) => (
                <MealCell key={`${day}-${slot}`}>{renderSlot(day, slot)}</MealCell>
              ))}
            </Fragment>
          ))}
        </PlannerGrid>
      </Box>

      <MealDetailModal meal={selectedMeal} open={modalOpen} onClose={handleCloseModal} />

      <MealPickerDialog
        open={pickerTarget !== null}
        day={pickerTarget?.day ?? null}
        slot={pickerTarget?.slot ?? null}
        currentMealNumber={pickerTarget ? getMeal(pickerTarget.day, pickerTarget.slot)?.number : undefined}
        onPick={handlePick}
        onClose={closePicker}
      />
    </PageContainer>
  );
};
