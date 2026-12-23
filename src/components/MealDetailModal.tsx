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
import RestaurantIcon from '@mui/icons-material/Restaurant';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Meal, MealType, isGroupSameAsMealType } from '../data/meals';
import { getMealTypeColor } from '../theme';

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

const ModalHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'flex-end',
  padding: theme.spacing(1, 1, 0, 1),
}));

const ModalContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  overflowY: 'auto',
  flex: 1,
}));

const MealTypeChip = styled(Chip)<{ mealtype: MealType }>(({ theme, mealtype }) => ({
  backgroundColor: getMealTypeColor(theme, mealtype),
  color: '#fff',
  fontWeight: 600,
}));

const StatBadge = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(0.75, 1.5),
  borderRadius: theme.shape.borderRadius,
  fontWeight: 500,
}));

const NutritionGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
  gap: theme.spacing(1),
}));

const NutritionValue = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(1, 1.5),
  borderRadius: theme.shape.borderRadius,
  textAlign: 'center',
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

  const { nutrition } = meal;

  const nutritionValues: { label: string; value?: number; unit: string }[] = nutrition
    ? [
        { label: 'Calories', value: nutrition.calories, unit: 'kcal' },
        { label: 'Protein', value: nutrition.protein, unit: 'g' },
        { label: 'Carbs', value: nutrition.carbs, unit: 'g' },
        { label: 'Fat', value: nutrition.fat, unit: 'g' },
        { label: 'Fiber', value: nutrition.fiber, unit: 'g' },
      ]
    : [];

  const handleAddToGroceryList = () => {
    // In a real app, this would add items to the grocery list
    // For now, we'll just show an alert
    alert(`Added ${meal.ingredients.length} ingredients from "${meal.name}" to your grocery list!`);
  };

  return (
    <Modal open={open} onClose={onClose} aria-labelledby="meal-detail-title">
      <ModalContainer>
        <ModalHeader>
          <IconButton onClick={onClose} size="small" aria-label="close">
            <CloseIcon />
          </IconButton>
        </ModalHeader>

        <ModalContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
            <MealTypeChip
              label={meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)}
              mealtype={meal.mealType}
              size="small"
            />
            {!isGroupSameAsMealType(meal) && <Chip label={meal.group} size="small" variant="outlined" />}
            <Chip label={`#${meal.number}`} size="small" variant="outlined" />
          </Box>

          <Typography variant="h4" component="h2" id="meal-detail-title" sx={{ fontWeight: 700, mb: 2 }}>
            {meal.name}
          </Typography>

          {(meal.servings || meal.cookTime) && (
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              {meal.servings && (
                <StatBadge>
                  <RestaurantIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                  <span>Serves {meal.servings}</span>
                </StatBadge>
              )}
              {meal.cookTime && (
                <StatBadge>
                  <AccessTimeIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                  <span>{meal.cookTime}</span>
                </StatBadge>
              )}
            </Box>
          )}

          {meal.links.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
              {meal.links.map((link, index) => (
                <Button
                  key={link}
                  variant="outlined"
                  size="small"
                  endIcon={<OpenInNewIcon />}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {(() => {
                    const label = /instagram\.com/i.test(link) ? 'Open reel' : 'View recipe';
                    return meal.links.length > 1 ? `${label} ${index + 1}` : label;
                  })()}
                </Button>
              ))}
            </Box>
          )}

          {nutrition && (
            <Section>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                <SectionTitle variant="h5" sx={{ mb: 0 }}>
                  Nutrition
                </SectionTitle>
                <Chip
                  label={nutrition.basis === 'per serving' ? 'Per serving' : 'Whole recipe'}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  label={
                    nutrition.source === 'estimate'
                      ? 'Estimate'
                      : nutrition.source === 'recipe'
                        ? 'From the recipe'
                        : 'From the reel'
                  }
                  size="small"
                  color={nutrition.source === 'estimate' ? 'warning' : 'default'}
                  variant={nutrition.source === 'estimate' ? 'filled' : 'outlined'}
                />
              </Box>
              <NutritionGrid>
                {nutritionValues
                  .filter((item) => item.value !== undefined)
                  .map((item) => (
                    <NutritionValue key={item.label}>
                      <Typography variant="body1" sx={{ fontWeight: 700 }}>
                        {item.value} {item.unit}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.label}
                      </Typography>
                    </NutritionValue>
                  ))}
              </NutritionGrid>
              {nutrition.note && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {nutrition.note}
                </Typography>
              )}
            </Section>
          )}

          {meal.notes && meal.notes.length > 0 && (
            <Section>
              <SectionTitle variant="h5">Notes</SectionTitle>
              <List dense>
                {meal.notes.map((note, index) => (
                  <ListItem key={index} sx={{ py: 0.25 }}>
                    <ListItemText primary={<Typography variant="body2">• {note}</Typography>} />
                  </ListItem>
                ))}
              </List>
            </Section>
          )}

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
              {meal.ingredients.map((ingredient, index) => {
                const quantity = [ingredient.amount, ingredient.unit].filter(Boolean).join(' ');
                return (
                  <ListItem key={index} sx={{ py: 0.5 }}>
                    <ListItemText
                      primary={
                        <Typography variant="body2">
                          {quantity && <strong>{quantity} </strong>}
                          {ingredient.name}
                          {ingredient.note && (
                            <Box component="span" sx={{ color: 'text.secondary' }}>
                              {' '}
                              ({ingredient.note})
                            </Box>
                          )}
                        </Typography>
                      }
                    />
                  </ListItem>
                );
              })}
            </List>
          </Section>

          <Divider sx={{ my: 2 }} />

          <Section>
            <SectionTitle variant="h5">Instructions</SectionTitle>
            {meal.steps.length > 0 ? (
              <List>
                {meal.steps.map((step, index) => (
                  <ListItem key={index} sx={{ alignItems: 'flex-start', gap: 2, py: 1 }}>
                    <StepNumber>{index + 1}</StepNumber>
                    <ListItemText primary={step} />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No steps yet. Check the reel.
              </Typography>
            )}
          </Section>
        </ModalContent>
      </ModalContainer>
    </Modal>
  );
};
