import { styled } from '@mui/material/styles';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import CardContent from '@mui/material/CardContent';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import { Meal, MealType } from '../data/meals';

interface MealCardProps {
  meal: Meal;
  onClick: () => void;
  compact?: boolean;
}

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: theme.shadows[8],
  },
}));

const StyledCardMedia = styled(CardMedia)<{ compact?: boolean }>(({ compact }) => ({
  height: compact ? 120 : 160,
  backgroundSize: 'cover',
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

const MealTypeChip = styled(Chip)<{ mealtype: MealType }>(({ theme, mealtype }) => {
  const colorMap: Record<MealType, string> = {
    breakfast: theme.palette.breakfast.main,
    lunch: theme.palette.lunch.main,
    dinner: theme.palette.dinner.main,
    snack: theme.palette.snack.main,
  };
  return {
    backgroundColor: colorMap[mealtype],
    color: '#fff',
    fontWeight: 600,
    fontSize: '0.7rem',
    height: 22,
  };
});

const TagChip = styled(Chip)(({ theme }) => ({
  height: 20,
  fontSize: '0.65rem',
  backgroundColor: theme.palette.grey[200],
  '& .MuiChip-label': {
    padding: '0 6px',
  },
}));

export const MealCard = ({ meal, onClick, compact = false }: MealCardProps) => {
  const displayTags = meal.tags.slice(0, compact ? 2 : 3);

  return (
    <StyledCard onClick={onClick}>
      <CardActionArea sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <StyledCardMedia
          image={meal.image}
          title={meal.name}
          compact={compact}
        />
        <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <MealTypeChip
              label={meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)}
              mealtype={meal.mealType}
              size="small"
            />
          </Box>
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
          {!compact && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                mb: 1,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {meal.description}
            </Typography>
          )}
          <BadgeContainer>
            <StatBadge>
              <FitnessCenterIcon sx={{ fontSize: 14 }} />
              {meal.protein}g
            </StatBadge>
            <StatBadge>
              <AccessTimeIcon sx={{ fontSize: 14 }} />
              {meal.cookTime}min
            </StatBadge>
          </BadgeContainer>
          {!compact && (
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
              {displayTags.map((tag) => (
                <TagChip key={tag} label={tag} size="small" />
              ))}
            </Box>
          )}
        </CardContent>
      </CardActionArea>
    </StyledCard>
  );
};
