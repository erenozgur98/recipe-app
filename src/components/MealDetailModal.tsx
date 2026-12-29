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
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useState } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import Tooltip from '@mui/material/Tooltip';
import { AddToPlanDialog } from './AddToPlanDialog';
import { RecipeEditorDialog } from './RecipeEditorDialog';
import { CookedDialog } from './CookedDialog';
import { PantryBadge } from './MealCard';
import { checkPantry, getMealItems } from '../data/pantry';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Meal, MealType, PLANNER_SLOTS, isGroupSameAsMealType, mealFitsSlot } from '../data/meals';
import { useAppData } from '../hooks/useAppData';
import { getMealTypeColor } from '../theme';
import { ABOVE_BOTTOM_NAV, useIsPhone } from './mobile';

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
  // Phones: full screen. The close button stays at the top while the recipe scrolls.
  [theme.breakpoints.down('sm')]: {
    top: 0,
    left: 0,
    transform: 'none',
    width: '100%',
    height: '100%',
    maxWidth: 'none',
    maxHeight: 'none',
    borderRadius: 0,
  },
}));

const ModalHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'flex-end',
  padding: theme.spacing(1, 1, 0, 1),
  // Phones: clear of the notch, with a line so the scrolling recipe doesn't blend in.
  [theme.breakpoints.down('sm')]: {
    paddingTop: `calc(${theme.spacing(1)} + env(safe-area-inset-top))`,
    paddingBottom: theme.spacing(0.5),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
}));

// Phones: "Add to plan" pinned to the bottom, in thumb reach.
const ModalFooter = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
  paddingBottom: `calc(${theme.spacing(1.5)} + env(safe-area-inset-bottom))`,
  borderTop: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.paper,
}));

const ModalContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  overflowY: 'auto',
  flex: 1,
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2),
    paddingBottom: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
  },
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

export const MealDetailModal = ({ meal: openedMeal, open, onClose }: MealDetailModalProps) => {
  const { getMeal, recipes, deleteRecipe, pantry } = useAppData();
  const [cookedOpen, setCookedOpen] = useState(false);
  const [addToPlanOpen, setAddToPlanOpen] = useState(false);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const phone = useIsPhone();

  if (!openedMeal) return null;

  // The latest version, so edits show right away.
  const meal = getMeal(openedMeal.number) ?? openedMeal;
  const ownRecipe = meal.isMine ? recipes.find((recipe) => recipe.number === meal.number) : undefined;

  const handleDelete = () => {
    setConfirmDeleteOpen(false);
    onClose();
    deleteRecipe(meal.number);
  };

  // Sides can't go in the planner, so they don't get the button.
  const canPlan = PLANNER_SLOTS.some((slot) => mealFitsSlot(meal, slot));

  const { nutrition } = meal;
  const pantryCheck = checkPantry(getMealItems(meal.ingredients), pantry);

  // A mark next to each ingredient: have it, running low, or missing. Water has none.
  const pantryMark = (name: string) => {
    if (name === 'water') return null;
    const status = pantry.get(name)?.status;
    if (status === 'have') {
      return (
        <Tooltip title="In your pantry" arrow>
          <CheckCircleIcon sx={{ fontSize: 18, color: 'success.main' }} aria-label="in your pantry" />
        </Tooltip>
      );
    }
    if (status === 'low') {
      return (
        <Tooltip title="Running low" arrow>
          <ErrorOutlineIcon sx={{ fontSize: 18, color: 'warning.main' }} aria-label="running low" />
        </Tooltip>
      );
    }
    return (
      <Tooltip title={status === 'out' ? 'Out at home' : 'Not in your pantry'} arrow>
        <RadioButtonUncheckedIcon sx={{ fontSize: 18, color: 'text.disabled' }} aria-label="missing" />
      </Tooltip>
    );
  };

  const nutritionValues: { label: string; value?: number; unit: string }[] = nutrition
    ? [
        { label: 'Calories', value: nutrition.calories, unit: 'kcal' },
        { label: 'Protein', value: nutrition.protein, unit: 'g' },
        { label: 'Carbs', value: nutrition.carbs, unit: 'g' },
        { label: 'Fat', value: nutrition.fat, unit: 'g' },
        { label: 'Fiber', value: nutrition.fiber, unit: 'g' },
      ]
    : [];

  return (
    <>
    <Modal open={open} onClose={onClose} aria-labelledby="meal-detail-title">
      <ModalContainer>
        <ModalHeader>
          <IconButton onClick={onClose} size={phone ? 'medium' : 'small'} aria-label="close">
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
            {!meal.isMine && <Chip label={`#${meal.number}`} size="small" variant="outlined" />}
            {ownRecipe && (
              <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                <Button size="small" startIcon={<EditIcon />} onClick={() => setEditorOpen(true)}>
                  Edit
                </Button>
                <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setConfirmDeleteOpen(true)}>
                  Delete
                </Button>
              </Box>
            )}
          </Box>

          <Typography
            variant="h4"
            component="h2"
            id="meal-detail-title"
            sx={(theme) => ({
              fontWeight: 700,
              mb: 2,
              [theme.breakpoints.down('sm')]: { fontSize: '1.5rem', lineHeight: 1.25, mb: 1.5 },
            })}
          >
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
                        : nutrition.source === 'mine'
                          ? 'Your numbers'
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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <SectionTitle variant="h5">Ingredients</SectionTitle>
              {!phone && (
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<LocalDiningIcon />}
                    onClick={() => setCookedOpen(true)}
                  >
                    Cooked it
                  </Button>
                  {canPlan && (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<EventAvailableIcon />}
                      onClick={() => setAddToPlanOpen(true)}
                    >
                      Add to plan
                    </Button>
                  )}
                </Box>
              )}
            </Box>
            {pantryCheck.total > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
                <PantryBadge check={pantryCheck} />
                <Typography variant="caption" color="text.secondary">
                  You have {pantryCheck.total - pantryCheck.missing.length} of {pantryCheck.total}
                </Typography>
              </Box>
            )}
            <List dense>
              {meal.ingredients.map((ingredient, index) => {
                const quantity = [ingredient.amount, ingredient.unit].filter(Boolean).join(' ');
                return (
                  <ListItem key={index} sx={{ py: 0.5, gap: 1.25 }}>
                    <Box sx={{ display: 'flex', width: 18, flexShrink: 0 }}>{pantryMark(ingredient.name)}</Box>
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
                {meal.isMine ? 'No steps yet.' : 'No steps yet. Check the reel.'}
              </Typography>
            )}
          </Section>
        </ModalContent>

        {phone && (
          <ModalFooter sx={{ display: 'flex', gap: 1 }}>
            <Button
              fullWidth
              size="large"
              variant="outlined"
              startIcon={<LocalDiningIcon />}
              onClick={() => setCookedOpen(true)}
            >
              Cooked it
            </Button>
            {canPlan && (
              <Button
                fullWidth
                size="large"
                variant="contained"
                startIcon={<EventAvailableIcon />}
                onClick={() => setAddToPlanOpen(true)}
              >
                Add to plan
              </Button>
            )}
          </ModalFooter>
        )}
      </ModalContainer>
    </Modal>

    {canPlan && (
      <AddToPlanDialog
        meal={meal}
        open={addToPlanOpen}
        onClose={() => setAddToPlanOpen(false)}
        onAdded={setAddedMessage}
      />
    )}

    <CookedDialog meal={meal} open={cookedOpen} onClose={() => setCookedOpen(false)} />

    {ownRecipe && (
      <RecipeEditorDialog
        open={editorOpen}
        recipe={ownRecipe}
        onClose={() => setEditorOpen(false)}
      />
    )}

    <Dialog open={confirmDeleteOpen} onClose={() => setConfirmDeleteOpen(false)}>
      <DialogTitle>Delete "{meal.name}"?</DialogTitle>
      <DialogContent>
        <DialogContentText>It also comes out of every week it's planned in. This can't be undone.</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setConfirmDeleteOpen(false)}>Cancel</Button>
        <Button color="error" variant="contained" onClick={handleDelete}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>

    <Snackbar
      open={addedMessage !== null}
      autoHideDuration={4000}
      onClose={() => setAddedMessage(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      sx={{ bottom: { xs: ABOVE_BOTTOM_NAV, md: 24 } }}
    >
      <Alert severity="success" variant="filled" onClose={() => setAddedMessage(null)} sx={{ width: '100%' }}>
        {addedMessage}
      </Alert>
    </Snackbar>
    </>
  );
};
