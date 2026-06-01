import { styled } from '@mui/material/styles';
import Modal from '@mui/material/Modal';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Meal, MealType, Difficulty } from '../data/meals';

interface MealDetailModalProps {
  meal: Meal | null;
  open: boolean;
  onClose: () => void;
}

const ModalContainer = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '90%',
  maxWidth: 700,
  maxHeight: '90vh',
  backgroundColor: theme.palette.background.paper,
  borderRadius: theme.shape.borderRadius * 2,
  boxShadow: theme.shadows[24],
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
}));

const ModalHeader = styled(Box)({
  position: 'relative',
});

const HeroImage = styled('img')({
  width: '100%',
  height: 250,
  objectFit: 'cover',
});

const CloseButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  right: theme.spacing(1),
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 1)',
  },
}));

const ModalContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  overflowY: 'auto',
  flex: 1,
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
  };
});

const DifficultyChip = styled(Chip)<{ difficulty: Difficulty }>(({ theme, difficulty }) => {
  const colorMap: Record<Difficulty, string> = {
    easy: theme.palette.success.main,
    medium: theme.palette.warning.main,
    hard: theme.palette.error.main,
  };
  return {
    backgroundColor: colorMap[difficulty],
    color: '#fff',
    fontWeight: 500,
  };
});

const StatBadge = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(0.75, 1.5),
  borderRadius: theme.shape.borderRadius,
  fontWeight: 500,
}));

const TagsContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
  marginTop: theme.spacing(2),
}));

const Section = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(3),
}));

const SectionTitle = styled(Typography)(({ theme }) => ({
  fontWeight: 600,
  marginBottom: theme.spacing(1.5),
  color: theme.palette.text.primary,
}));

const StepNumber = styled(Box)(({ theme }) => ({
  width: 28,
  height: 28,
  borderRadius: '50%',
  backgroundColor: theme.palette.primary.main,
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 600,
  fontSize: '0.875rem',
  flexShrink: 0,
}));

export const MealDetailModal = ({ meal, open, onClose }: MealDetailModalProps) => {
  if (!meal) return null;

  const handleAddToGroceryList = () => {
    // In a real app, this would add items to the grocery list
    // For now, we'll just show an alert
    alert(`Added ${meal.ingredients.length} ingredients from "${meal.name}" to your grocery list!`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="meal-detail-title"
      aria-describedby="meal-detail-description"
    >
      <ModalContainer>
        <ModalHeader>
          <HeroImage src={meal.image} alt={meal.name} />
          <CloseButton onClick={onClose} size="small">
            <CloseIcon />
          </CloseButton>
        </ModalHeader>

        <ModalContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <MealTypeChip
              label={meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)}
              mealtype={meal.mealType}
              size="small"
            />
            {meal.day && (
              <Chip label={meal.day} size="small" variant="outlined" />
            )}
            {meal.isBonus && (
              <Chip label="Bonus Recipe" size="small" color="secondary" />
            )}
          </Box>

          <Typography variant="h4" component="h2" id="meal-detail-title" sx={{ fontWeight: 700, mb: 1 }}>
            {meal.name}
          </Typography>

          <Typography variant="body1" color="text.secondary" id="meal-detail-description" sx={{ mb: 2 }}>
            {meal.description}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <StatBadge>
              <FitnessCenterIcon sx={{ fontSize: 18, color: 'primary.main' }} />
              <span>{meal.protein}g protein</span>
            </StatBadge>
            <StatBadge>
              <AccessTimeIcon sx={{ fontSize: 18, color: 'primary.main' }} />
              <span>{meal.cookTime} min</span>
            </StatBadge>
            <DifficultyChip
              icon={<SignalCellularAltIcon sx={{ fontSize: 16 }} />}
              label={meal.difficulty.charAt(0).toUpperCase() + meal.difficulty.slice(1)}
              difficulty={meal.difficulty}
              size="small"
            />
          </Box>

          <TagsContainer>
            {meal.tags.map((tag) => (
              <Chip key={tag} label={tag} size="small" variant="outlined" />
            ))}
          </TagsContainer>

          <Section>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <SectionTitle variant="h5">Ingredients</SectionTitle>
              <Button
                variant="contained"
                size="small"
                startIcon={<AddShoppingCartIcon />}
                onClick={handleAddToGroceryList}
              >
                Add to Grocery List
              </Button>
            </Box>
            <List dense>
              {meal.ingredients.map((ingredient, index) => (
                <ListItem key={index} sx={{ py: 0.5 }}>
                  <ListItemText
                    primary={
                      <Typography variant="body2">
                        <strong>{ingredient.amount} {ingredient.unit}</strong> {ingredient.name}
                      </Typography>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Section>

          <Divider sx={{ my: 2 }} />

          <Section>
            <SectionTitle variant="h5">Instructions</SectionTitle>
            <List>
              {meal.steps.map((step, index) => (
                <ListItem key={index} sx={{ alignItems: 'flex-start', gap: 2, py: 1 }}>
                  <StepNumber>{index + 1}</StepNumber>
                  <ListItemText primary={step} />
                </ListItem>
              ))}
            </List>
          </Section>
        </ModalContent>
      </ModalContainer>
    </Modal>
  );
};
