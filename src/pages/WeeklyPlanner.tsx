import { useState } from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Badge from '@mui/material/Badge';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Chip from '@mui/material/Chip';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import {
  weekPlans,
  DAYS,
  Meal,
  Day,
  MealType,
  WeekPlan,
  getMealForWeek,
  getWeekProtein,
} from '../data/meals';
import { MealCard } from '../components/MealCard';
import { MealDetailModal } from '../components/MealDetailModal';

const PLANNER_MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner'];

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

const MealTypeLabel = styled(Box)<{ mealtype: MealType }>(({ theme, mealtype }) => {
  const colorMap: Record<MealType, string> = {
    breakfast: theme.palette.breakfast.main,
    lunch: theme.palette.lunch.main,
    dinner: theme.palette.dinner.main,
    snack: theme.palette.snack.main,
  };
  return {
    padding: theme.spacing(1.5),
    backgroundColor: colorMap[mealtype],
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

export const WeeklyPlanner = () => {
  const [selectedWeek, setSelectedWeek] = useState<WeekPlan | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleWeekSelect = (week: WeekPlan) => {
    setSelectedWeek(week);
  };

  const handleBackToWeeks = () => {
    setSelectedWeek(null);
  };

  const handleMealClick = (meal: Meal) => {
    setSelectedMeal(meal);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedMeal(null);
  };

  // Week Selection View
  if (!selectedWeek) {
    return (
      <PageContainer>
        <Header>
          <Box>
            <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarMonthIcon sx={{ fontSize: 40 }} />
              Weekly Meal Plans
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Choose a week to view your GF/DF/EF meal plan
            </Typography>
          </Box>
        </Header>

        <WeekSelectorContainer>
          <Grid container spacing={3}>
            {weekPlans.map((week) => {
              const totalProtein = getWeekProtein(week);
              return (
                <Grid item xs={12} sm={6} md={3} key={week.id}>
                  <WeekCard>
                    <CardActionArea
                      onClick={() => handleWeekSelect(week)}
                      sx={{ height: '100%' }}
                    >
                      <WeekCardContent>
                        <WeekNumber>
                          <CalendarMonthIcon color="primary" />
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {week.name.split(':')[0]}
                          </Typography>
                        </WeekNumber>
                        <Typography
                          variant="subtitle1"
                          sx={{ fontWeight: 600, color: 'primary.main', mb: 1 }}
                        >
                          {week.name.split(':')[1]}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2, flexGrow: 1 }}
                        >
                          {week.description}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Chip
                            icon={<FitnessCenterIcon />}
                            label={`${totalProtein}g protein`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                          <Chip
                            label="21 meals"
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      </WeekCardContent>
                    </CardActionArea>
                  </WeekCard>
                </Grid>
              );
            })}
          </Grid>
        </WeekSelectorContainer>

        <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
            About These Meal Plans
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Each week features 21 meals (breakfast, lunch, and dinner for 7 days) that are 100%
            gluten-free, dairy-free, and egg-free. Meals are designed to be nutritious,
            delicious, and easy to prepare. Choose a week based on your preferences -
            whether you want quick meals, high protein, or global flavors!
          </Typography>
        </Box>
      </PageContainer>
    );
  }

  // Week Plan Detail View
  const totalProtein = getWeekProtein(selectedWeek);

  return (
    <PageContainer>
      <Header>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={handleBackToWeeks}
            sx={{ mb: 1 }}
          >
            Back to All Weeks
          </Button>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700 }}>
            {selectedWeek.name}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {selectedWeek.description}
          </Typography>
        </Box>
        <Tooltip title="Total protein for the entire week" arrow>
          <Badge badgeContent="Weekly" color="secondary" sx={{ '& .MuiBadge-badge': { top: -5, right: -10 } }}>
            <ProteinBadge>
              <FitnessCenterIcon />
              <span>{totalProtein}g Protein</span>
            </ProteinBadge>
          </Badge>
        </Tooltip>
      </Header>

      {/* Mobile View - Stacked Layout */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {DAYS.map((day) => (
          <Box key={day} sx={{ mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>
              {day}
            </Typography>
            <Grid container spacing={2}>
              {PLANNER_MEAL_TYPES.map((mealType) => {
                const meal = getMealForWeek(selectedWeek, day, mealType);
                return meal ? (
                  <Grid item xs={12} sm={4} key={mealType}>
                    <MealCard meal={meal} onClick={() => handleMealClick(meal)} compact />
                  </Grid>
                ) : null;
              })}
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
          {PLANNER_MEAL_TYPES.map((mealType) => (
            <>
              <MealTypeLabel key={`label-${mealType}`} mealtype={mealType}>
                {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
              </MealTypeLabel>
              {DAYS.map((day) => {
                const meal = getMealForWeek(selectedWeek, day, mealType);
                return (
                  <MealCell key={`${day}-${mealType}`}>
                    {meal && (
                      <MealCard
                        meal={meal}
                        onClick={() => handleMealClick(meal)}
                        compact
                      />
                    )}
                  </MealCell>
                );
              })}
            </>
          ))}
        </PlannerGrid>
      </Box>

      <MealDetailModal
        meal={selectedMeal}
        open={modalOpen}
        onClose={handleCloseModal}
      />
    </PageContainer>
  );
};
