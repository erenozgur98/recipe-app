import { ReactNode } from 'react';
import { alpha, styled } from '@mui/material/styles';
import KitchenIcon from '@mui/icons-material/Kitchen';
import Divider from '@mui/material/Divider';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Meal, MealType, getGroupLabels } from '../data/meals';
import { getMealTypeColor } from '../theme';
import { PantryCheck } from '../data/pantry';

// Cook times longer than this don't fit on the card. The full text is in the modal.
const MAX_CARD_COOK_TIME_LENGTH = 25;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface MealCardProps {
  meal: Meal;
  onClick: () => void;
  /** Smaller card for the planner: only as tall as its content, tighter padding, no lift on hover. */
  compact?: boolean;
  /** Controls shown inside the card under a divider. Clicking them doesn't open the meal. */
  footer?: ReactNode;
  /** Leaves out the meal type chip, for planner slots that already say it. */
  hideTypeChip?: boolean;
  /** Shows whether the pantry has everything this meal needs. */
  pantryCheck?: PantryCheck;
}

/** "Have everything" or "Missing 3", for planned meals. */
export const PantryBadge = ({ check }: { check: PantryCheck }) => {
  if (check.total === 0) return null;
  const complete = check.missing.length === 0;
  const label = complete
    ? check.low.length > 0
      ? `Have everything (${check.low.length} low)`
      : 'Have everything'
    : `Missing ${check.missing.length}`;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        fontSize: '0.75rem',
        fontWeight: 600,
        px: 0.75,
        py: 0.25,
        borderRadius: 1,
        color: complete ? 'success.dark' : 'warning.dark',
        bgcolor: (theme) => alpha(complete ? theme.palette.success.main : theme.palette.warning.main, 0.12),
      }}
    >
      <KitchenIcon sx={{ fontSize: 14 }} />
      {label}
    </Box>
  );
};

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: theme.shadows[8],
  },
  // Touch screens: no lift, since a tap leaves the card stuck in its hover state.
  '@media (hover: none)': {
    '&:hover': {
      transform: 'none',
      boxShadow: theme.shadows[1],
    },
  },
}));

const BadgeContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(0.5),
  flexWrap: 'wrap',
  marginTop: theme.spacing(1),
}));

const StatBadge = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(0.25, 0.75),
  borderRadius: theme.shape.borderRadius / 2,
  fontSize: '0.75rem',
  color: theme.palette.text.secondary,
}));

const MealTypeChip = styled(Chip)<{ mealtype: MealType }>(({ theme, mealtype }) => ({
  backgroundColor: getMealTypeColor(theme, mealtype),
  color: '#fff',
  fontWeight: 600,
  fontSize: '0.7rem',
  height: 22,
}));

const GroupChip = styled(Chip)(({ theme }) => ({
  height: 20,
  fontSize: '0.65rem',
  backgroundColor: theme.palette.grey[200],
  '& .MuiChip-label': {
    padding: '0 6px',
  },
}));

export const MealCard = ({ meal, onClick, compact = false, footer, hideTypeChip = false, pantryCheck }: MealCardProps) => {
  const { nutrition } = meal;
  const showCookTime =
    !compact && !!meal.cookTime && meal.cookTime.length <= MAX_CARD_COOK_TIME_LENGTH;
  const groupLabels = compact ? [] : getGroupLabels(meal);

  return (
    <StyledCard
      sx={
        compact
          ? { height: 'auto', '&:hover': { transform: 'none', boxShadow: '0 4px 14px rgba(0,0,0,0.12)' } }
          : undefined
      }
    >
      <CardActionArea
        onClick={onClick}
        sx={{
          height: compact ? 'auto' : '100%',
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'flex-start',
        }}
      >
        <CardContent
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            ...(compact && { p: 1.5, '&:last-child': { pb: 1.5 } }),
          }}
        >
          {!hideTypeChip && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <MealTypeChip label={capitalize(meal.mealType)} mealtype={meal.mealType} size="small" />
            </Box>
          )}
          <Typography
            variant={compact ? 'body2' : 'h6'}
            component="h3"
            sx={{
              fontWeight: 600,
              mb: 0.5,
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {meal.name}
          </Typography>
          {(nutrition?.protein !== undefined || showCookTime) && (
            <BadgeContainer>
              {nutrition?.protein !== undefined && (
                <StatBadge>
                  <FitnessCenterIcon sx={{ fontSize: 14 }} />
                  {nutrition.protein}g {nutrition.basis === 'per serving' ? 'per serving' : 'whole recipe'}
                  {nutrition.source === 'estimate' && ' (est.)'}
                </StatBadge>
              )}
              {showCookTime && (
                <StatBadge>
                  <AccessTimeIcon sx={{ fontSize: 14 }} />
                  {meal.cookTime}
                </StatBadge>
              )}
            </BadgeContainer>
          )}
          {groupLabels.length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
              {groupLabels.map((group) => (
                <GroupChip key={group} label={group} size="small" />
              ))}
            </Box>
          )}
          {pantryCheck && pantryCheck.total > 0 && (
            <Box sx={{ mt: 1 }}>
              <PantryBadge check={pantryCheck} />
            </Box>
          )}
        </CardContent>
      </CardActionArea>
      {footer && (
        <>
          <Divider />
          {footer}
        </>
      )}
    </StyledCard>
  );
};

/** Slim card for phone lists: a color stripe for the meal type, the name, and one line of details. */
export const MealRow = ({ meal, onClick }: { meal: Meal; onClick: () => void }) => {
  const { nutrition } = meal;
  const protein =
    nutrition?.protein !== undefined
      ? `${nutrition.protein}g protein${nutrition.basis === 'whole recipe' ? ' (whole recipe)' : ''}${
          nutrition.source === 'estimate' ? ' (est.)' : ''
        }`
      : null;
  const cookTime = meal.cookTime && meal.cookTime.length <= MAX_CARD_COOK_TIME_LENGTH ? meal.cookTime : null;
  const details = [capitalize(meal.mealType), protein, cookTime, ...getGroupLabels(meal)].filter(Boolean).join(' · ');

  return (
    <Card>
      <CardActionArea
        onClick={onClick}
        sx={{ display: 'flex', alignItems: 'stretch', justifyContent: 'flex-start' }}
      >
        <Box sx={{ width: 6, flexShrink: 0, bgcolor: (theme) => getMealTypeColor(theme, meal.mealType) }} />
        <Box sx={{ flex: 1, minWidth: 0, py: 1.25, pl: 1.5, pr: 0.5 }}>
          <Typography
            variant="body1"
            component="h3"
            sx={{
              fontWeight: 600,
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {meal.name}
          </Typography>
          <Typography variant="caption" component="p" color="text.secondary" noWrap sx={{ mt: 0.25 }}>
            {details}
          </Typography>
        </Box>
        <ChevronRightIcon sx={{ alignSelf: 'center', color: 'text.disabled', mr: 1, flexShrink: 0 }} />
      </CardActionArea>
    </Card>
  );
};
