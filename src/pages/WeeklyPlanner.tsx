import { DragEvent, Fragment, MouseEvent, ReactElement, TouchEvent, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FreeBreakfastIcon from '@mui/icons-material/FreeBreakfast';
import LunchDiningIcon from '@mui/icons-material/LunchDining';
import DinnerDiningIcon from '@mui/icons-material/DinnerDining';
import KitchenIcon from '@mui/icons-material/Kitchen';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import OpenWithIcon from '@mui/icons-material/OpenWith';
import { useNavigate } from 'react-router-dom';
import { DAYS, Day, Meal, PlannerSlot, PLANNER_SLOTS, TOTAL_WEEK_SLOTS } from '../data/meals';
import { MAX_MEALS_PER_SLOT, MAX_PEOPLE, MAX_WEEKS, MAX_WEEK_NAME_LENGTH } from '../data/plan';
import { checkPantry, getMealItems } from '../data/pantry';
import { MealCard } from '../components/MealCard';
import { MealDetailModal } from '../components/MealDetailModal';
import { MealPickerDialog } from '../components/MealPickerDialog';
import { CookedDialog } from '../components/CookedDialog';
import { MoveMealDialog } from '../components/MoveMealDialog';
import { useAppData } from '../hooks/useAppData';
import {
  MealPosition,
  SlotPosition,
  describeProteinCount,
  summarizeWeek,
  useWeekPlan,
} from '../hooks/useWeekPlan';
import { getMealTypeColor } from '../theme';

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 1400,
  margin: '0 auto',
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2.5, 2, 3),
  },
}));

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing(3),
  flexWrap: 'wrap',
  gap: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2),
  },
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
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3),
  },
}));

const WeekCard = styled(Card)(({ theme }) => ({
  height: '100%',
  position: 'relative',
  transition: 'all 0.2s ease-in-out',
  border: '3px solid transparent',
  backgroundColor: theme.palette.background.paper,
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

const WeekCardContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2.5),
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  // Phones: slim rows.
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5, 2),
  },
}));

const WeekNumber = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(1),
  paddingRight: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(0.75),
  },
}));

const NewWeekCard = styled(ButtonBase)(({ theme }) => ({
  width: '100%',
  height: '100%',
  minHeight: 180,
  border: `2px dashed ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  color: theme.palette.text.secondary,
  fontSize: '1rem',
  fontWeight: 600,
  transition: 'border-color 0.2s ease, color 0.2s ease',
  // Only on devices with a real hover, so the color doesn't stick after a tap.
  '@media (hover: hover)': {
    '&:hover': {
      borderColor: theme.palette.primary.main,
      color: theme.palette.primary.main,
    },
  },
  // Phones: a slim row like the week rows.
  [theme.breakpoints.down('sm')]: {
    minHeight: 56,
    flexDirection: 'row',
  },
}));

const PlannerGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'auto repeat(7, 1fr)',
  gap: theme.spacing(1),
  overflowX: 'auto',
  paddingBottom: theme.spacing(2),
  [theme.breakpoints.down('lg')]: {
    gridTemplateColumns: 'auto repeat(7, minmax(150px, 1fr))',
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
  '@media (hover: hover)': {
    '&:hover': {
      borderColor: theme.palette.primary.main,
      color: theme.palette.primary.main,
    },
  },
  [theme.breakpoints.down('md')]: {
    minHeight: 64,
  },
}));

const CardControls = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  // Narrow day columns: the buttons go on two rows instead of spilling out.
  flexWrap: 'wrap',
  padding: theme.spacing(0.25, 0.5),
  color: theme.palette.text.secondary,
  '& .MuiIconButton-root': {
    padding: 4,
    color: theme.palette.text.secondary,
  },
  '& .MuiSvgIcon-root': {
    fontSize: 18,
  },
  '& .delete-button:hover': {
    color: theme.palette.error.main,
  },
  // Touch screens: bigger tap areas, about 36px.
  '@media (pointer: coarse)': {
    '& .MuiIconButton-root': {
      padding: 8,
    },
    '& .MuiSvgIcon-root': {
      fontSize: 20,
    },
  },
}));

const AddAnotherButton = styled(ButtonBase)(({ theme }) => ({
  width: '100%',
  minHeight: 36,
  border: `2px dashed ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  gap: theme.spacing(0.5),
  color: theme.palette.text.disabled,
  fontSize: '0.8rem',
  transition: 'border-color 0.2s ease, color 0.2s ease',
  '@media (hover: hover)': {
    '&:hover': {
      borderColor: theme.palette.primary.main,
      color: theme.palette.primary.main,
    },
  },
}));

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Headings for the slots in the phone day view.
const SLOT_ICONS: Record<PlannerSlot, ReactElement> = {
  breakfast: <FreeBreakfastIcon sx={{ fontSize: 20 }} />,
  lunch: <LunchDiningIcon sx={{ fontSize: 20 }} />,
  dinner: <DinnerDiningIcon sx={{ fontSize: 20 }} />,
};

// A sideways swipe at least this long changes the day on phones.
const SWIPE_DISTANCE = 60;
// Swipes that start this close to the screen edge belong to the browser (back and forward).
const SWIPE_EDGE = 24;

/** Which slot the meal picker is for. index is null when adding a meal, or the position of the meal being changed. */
interface PickerTarget {
  day: Day;
  slot: PlannerSlot;
  index: number | null;
}

export const WeeklyPlanner = () => {
  const navigate = useNavigate();
  const { weeks, setCurrentWeekId, addWeek, renameWeek, deleteWeek, getMeal, pantry } = useAppData();
  const [openWeekId, setOpenWeekId] = useState<string | null>(null);
  // Phones show one day at a time, starting on today. JS counts days from Sunday, DAYS starts on Monday.
  const [phoneDay, setPhoneDay] = useState<Day>(() => DAYS[(new Date().getDay() + 6) % 7]);
  const {
    week,
    getSlotMeals,
    addMeal,
    replaceMeal,
    removeMeal,
    setPeople,
    canPlace,
    copyMeal,
    moveMeal,
    filledSlots,
    weekProtein,
    plannedMeals,
    mealCount,
    proteinMealCount,
  } = useWeekPlan(openWeekId);
  // Which meals the protein total covers, since many recipes have no per-serving number yet.
  const proteinCounted = describeProteinCount({ mealCount, proteinMealCount });
  // The meal being dragged on the desktop grid, and the slot it's over.
  const [dragSource, setDragSource] = useState<(MealPosition & { mealNumber: number }) | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  // The meal the Move or copy dialog is for.
  const [moveTarget, setMoveTarget] = useState<{ meal: Meal; from: MealPosition } | null>(null);
  // How many of the week's ingredients the pantry has (low counts as having it).
  const weekPantry = checkPantry(
    plannedMeals.flatMap(({ meal }) => getMealItems(meal.ingredients)),
    pantry
  );
  const weekHaveCount = weekPantry.total - weekPantry.missing.length;
  const [cookedMeal, setCookedMeal] = useState<Meal | null>(null);

  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; weekId: string } | null>(null);
  const [renaming, setRenaming] = useState<{ weekId: string; name: string } | null>(null);
  const [deletingWeekId, setDeletingWeekId] = useState<string | null>(null);
  // Where a touch started in the phone day view, to tell a sideways swipe from a scroll.
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    const nearEdge = touch.clientX < SWIPE_EDGE || touch.clientX > window.innerWidth - SWIPE_EDGE;
    swipeStart.current = event.touches.length === 1 && !nearEdge ? { x: touch.clientX, y: touch.clientY } : null;
  };

  // Swipe left for the next day, right for the day before.
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Mostly sideways, so scrolling up and down never changes the day.
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return;
    const next = DAYS.indexOf(phoneDay) + (dx < 0 ? 1 : -1);
    if (next >= 0 && next < DAYS.length) setPhoneDay(DAYS[next]);
  };

  const openWeek = (weekId: string) => {
    setOpenWeekId(weekId);
    setCurrentWeekId(weekId);
  };

  const handleMealClick = (meal: Meal) => {
    setSelectedMeal(meal);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedMeal(null);
  };

  const handlePick = (mealNumber: number) => {
    if (pickerTarget) {
      const { day, slot, index } = pickerTarget;
      if (index === null) {
        addMeal(day, slot, mealNumber);
      } else {
        replaceMeal(day, slot, index, mealNumber);
      }
    }
    setPickerTarget(null);
  };

  const openMenu = (event: MouseEvent<HTMLElement>, weekId: string) => {
    event.stopPropagation();
    setMenu({ anchor: event.currentTarget, weekId });
  };

  const startRename = (weekId: string) => {
    const name = weeks.find((candidate) => candidate.id === weekId)?.name ?? '';
    setRenaming({ weekId, name });
    setMenu(null);
  };

  const saveRename = () => {
    if (renaming && renaming.name.trim()) renameWeek(renaming.weekId, renaming.name);
    setRenaming(null);
  };

  const duplicateWeek = (weekId: string) => {
    addWeek(weekId);
    setMenu(null);
  };

  const confirmDelete = () => {
    if (deletingWeekId) {
      deleteWeek(deletingWeekId);
      if (openWeekId === deletingWeekId) setOpenWeekId(null);
    }
    setDeletingWeekId(null);
  };

  const endDrag = () => {
    setDragSource(null);
    setDropTarget(null);
  };

  // A slot on the desktop grid takes a dragged meal if it has room (or already has that meal).
  // Dropping moves the meal. Holding Option (Alt) while dropping copies it.
  const dropHandlers = (day: Day, slot: PlannerSlot) => {
    const key = `${day}-${slot}`;
    const accepts = () =>
      dragSource !== null &&
      ((dragSource.day === day && dragSource.slot === slot) || canPlace(day, slot, dragSource.mealNumber));
    return {
      onDragOver: (event: DragEvent<HTMLDivElement>) => {
        if (!accepts()) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = event.altKey ? 'copy' : 'move';
        if (dropTarget !== key) setDropTarget(key);
      },
      onDragLeave: (event: DragEvent<HTMLDivElement>) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setDropTarget((current) => (current === key ? null : current));
      },
      onDrop: (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const from = dragSource;
        endDrag();
        if (!from) return;
        const to: SlotPosition = { day, slot };
        if (event.altKey) {
          copyMeal(from, to);
        } else {
          moveMeal(from, to);
        }
      },
    };
  };

  // phone: the one-day view, where each slot has a heading, so cards skip the type chip when it says the same.
  // Cards drag only on the desktop grid; phones use the Move or copy button.
  const renderSlot = (day: Day, slot: PlannerSlot, phone = false) => {
    const slotMeals = getSlotMeals(day, slot);
    if (slotMeals.length === 0) {
      return (
        <EmptySlot onClick={() => setPickerTarget({ day, slot, index: null })} aria-label={`Add ${slot} for ${day}`}>
          <AddIcon sx={{ fontSize: 18 }} />
          Add {slot}
        </EmptySlot>
      );
    }
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {slotMeals.map(({ meal, people }, index) => {
          const isDragged =
            dragSource !== null && dragSource.day === day && dragSource.slot === slot && dragSource.index === index;
          return (
            <Box
              key={`${meal.number}-${index}`}
              draggable={!phone}
              onDragStart={(event: DragEvent<HTMLDivElement>) => {
                event.dataTransfer.effectAllowed = 'copyMove';
                event.dataTransfer.setData('text/plain', meal.name);
                setDragSource({ day, slot, index, mealNumber: meal.number });
              }}
              onDragEnd={endDrag}
              sx={phone ? undefined : { cursor: 'grab', opacity: isDragged ? 0.4 : 1 }}
            >
              <MealCard
                meal={meal}
                onClick={() => handleMealClick(meal)}
                compact
                hideTypeChip={phone && meal.mealType === slot}
                pantryCheck={checkPantry(getMealItems(meal.ingredients), pantry)}
                footer={
                  <CardControls>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <IconButton
                        disabled={people <= 1}
                        onClick={() => setPeople(day, slot, index, people - 1)}
                        aria-label={`One less person for ${meal.name}`}
                      >
                        <RemoveIcon />
                      </IconButton>
                      <Tooltip title={people === 1 ? 'For 1 person' : `For ${people} people`} arrow>
                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.25, minWidth: 32, justifyContent: 'center' }}
                        >
                          <PersonOutlineIcon />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {people}
                          </Typography>
                        </Box>
                      </Tooltip>
                      <IconButton
                        disabled={people >= MAX_PEOPLE}
                        onClick={() => setPeople(day, slot, index, people + 1)}
                        aria-label={`One more person for ${meal.name}`}
                      >
                        <AddIcon />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: 'flex' }}>
                      <Tooltip title="Cooked it" arrow>
                        <IconButton onClick={() => setCookedMeal(meal)} aria-label={`Cooked ${meal.name}`}>
                          <LocalDiningIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Move or copy" arrow>
                        <IconButton
                          onClick={() => setMoveTarget({ meal, from: { day, slot, index } })}
                          aria-label={`Move or copy ${meal.name}`}
                        >
                          <OpenWithIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Change" arrow>
                        <IconButton
                          onClick={() => setPickerTarget({ day, slot, index })}
                          aria-label={`Change ${meal.name}`}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Remove" arrow>
                        <IconButton
                          className="delete-button"
                          onClick={() => removeMeal(day, slot, index)}
                          aria-label={`Remove ${meal.name}`}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </CardControls>
                }
              />
            </Box>
          );
        })}
        {slotMeals.length < MAX_MEALS_PER_SLOT && (
          <AddAnotherButton
            onClick={() => setPickerTarget({ day, slot, index: null })}
            aria-label={`Add another ${slot} for ${day}`}
          >
            <AddIcon sx={{ fontSize: 16 }} />
            Add another
          </AddAnotherButton>
        )}
      </Box>
    );
  };

  const dialogs = (
    <>
      <Menu anchorEl={menu?.anchor} open={menu !== null} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => menu && startRename(menu.weekId)}>
          <ListItemIcon>
            <DriveFileRenameOutlineIcon fontSize="small" />
          </ListItemIcon>
          Rename
        </MenuItem>
        <MenuItem onClick={() => menu && duplicateWeek(menu.weekId)} disabled={weeks.length >= MAX_WEEKS}>
          <ListItemIcon>
            <ContentCopyIcon fontSize="small" />
          </ListItemIcon>
          Duplicate
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menu) setDeletingWeekId(menu.weekId);
            setMenu(null);
          }}
          disabled={weeks.length <= 1}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>

      <Dialog open={renaming !== null} onClose={() => setRenaming(null)} fullWidth maxWidth="xs">
        <DialogTitle>Rename week</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Name"
            value={renaming?.name ?? ''}
            inputProps={{ maxLength: MAX_WEEK_NAME_LENGTH }}
            onChange={(event) => setRenaming((prev) => (prev ? { ...prev, name: event.target.value } : prev))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveRename();
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenaming(null)}>Cancel</Button>
          <Button variant="contained" onClick={saveRename} disabled={!renaming?.name.trim()}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deletingWeekId !== null} onClose={() => setDeletingWeekId(null)} maxWidth="xs">
        <DialogTitle>Delete {weeks.find((candidate) => candidate.id === deletingWeekId)?.name}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This removes the week's meals and its grocery checkmarks, on every device. It can't be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeletingWeekId(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );

  // Week Selection View (also shown if the open week was deleted on another device)
  if (!week) {
    return (
      <PageContainer>
        <Header>
          <Box>
            <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarMonthIcon sx={{ fontSize: { xs: 28, md: 40 } }} />
              Weekly Meal Plans
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
              Choose a week to view your meal plan
            </Typography>
          </Box>
        </Header>

        <WeekSelectorContainer>
          <Grid container spacing={{ xs: 1.5, sm: 3 }}>
            {weeks.map((savedWeek) => {
              const summary = summarizeWeek(savedWeek, getMeal);
              return (
                <Grid item xs={12} sm={6} md={3} key={savedWeek.id}>
                  <WeekCard>
                    <CardActionArea onClick={() => openWeek(savedWeek.id)} sx={{ height: '100%' }}>
                      <WeekCardContent>
                        <WeekNumber>
                          <CalendarMonthIcon color="primary" />
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {savedWeek.name}
                          </Typography>
                        </WeekNumber>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2, flexGrow: 1, display: { xs: 'none', sm: 'block' } }}
                        >
                          {summary.filledSlots === 0 ? 'No meals picked yet' : 'Click to view or change your meals'}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Chip
                            icon={<FitnessCenterIcon />}
                            label={
                              summary.mealCount > 0
                                ? `${summary.weekProtein}g protein · ${describeProteinCount(summary)}`
                                : `${summary.weekProtein}g protein`
                            }
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                          <Chip label={`${summary.filledSlots}/${TOTAL_WEEK_SLOTS} meals`} size="small" variant="outlined" />
                        </Box>
                      </WeekCardContent>
                    </CardActionArea>
                    <IconButton
                      size="small"
                      onClick={(event) => openMenu(event, savedWeek.id)}
                      aria-label={`Options for ${savedWeek.name}`}
                      sx={{ position: 'absolute', top: { xs: 8, sm: 12 }, right: 8 }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </WeekCard>
                </Grid>
              );
            })}
            {weeks.length < MAX_WEEKS && (
              <Grid item xs={12} sm={6} md={3}>
                <NewWeekCard onClick={() => addWeek()} aria-label="Add a new week">
                  <AddIcon sx={{ fontSize: 32 }} />
                  New week
                </NewWeekCard>
              </Grid>
            )}
          </Grid>
        </WeekSelectorContainer>

        {/* Phones: the same info, folded away until tapped */}
        <Accordion
          disableGutters
          elevation={0}
          sx={{ display: { xs: 'block', sm: 'none' }, bgcolor: 'grey.100', borderRadius: 2, '&:before': { display: 'none' } }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              How it works
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ pt: 0 }}>
            <Typography variant="body2" color="text.secondary">
              Each week has 21 slots: breakfast, lunch, and dinner for 7 days. Tap an empty slot to pick a meal, and
              use "Add another" to put more than one meal in a slot. The − and + buttons set how many people a meal is
              for. Swipe left or right to change the day. Any meal can go in any slot. Tap the arrows button on a meal
              to move or copy it to another day. Your weeks are saved to your account, so they show up on every device
              you sign in on. The weekly
              protein total counts each meal once per slot, whatever its people count, and only meals with per-serving
              protein numbers.
            </Typography>
          </AccordionDetails>
        </Accordion>

        <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2, display: { xs: 'none', sm: 'block' } }}>
          <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
            About These Meal Plans
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Each week has 21 slots: breakfast, lunch, and dinner for 7 days. Click an empty slot to pick a meal, and
            use "Add another" to put more than one meal in a slot. The − and + buttons set how many people a meal is
            for. Any meal can go in any slot. Drag a meal to another slot to move it, or hold Option (Alt) while you
            drop to copy it. The arrows button on a meal does the same. Your weeks are saved to your account, so they
            show up on every device you sign in on. The weekly protein total counts each meal once per slot, whatever its people count,
            and only meals with per-serving protein numbers.
          </Typography>
        </Box>

        {dialogs}
      </PageContainer>
    );
  }

  // Week Plan Detail View
  const pickerSlotMeals = pickerTarget ? getSlotMeals(pickerTarget.day, pickerTarget.slot) : [];
  const pickerCurrentMeal =
    pickerTarget && pickerTarget.index !== null ? pickerSlotMeals[pickerTarget.index]?.meal.number : undefined;

  return (
    <PageContainer>
      {/* Phones: one compact row instead of the big header */}
      <Box sx={{ display: { xs: 'flex', sm: 'none' }, alignItems: 'center', gap: 0.5, mb: 1 }}>
        <IconButton edge="start" onClick={() => setOpenWeekId(null)} aria-label="Back to all weeks">
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" component="h1" noWrap sx={{ fontWeight: 700, fontSize: '1.25rem' }}>
            {week.name}
          </Typography>
          <Typography variant="caption" component="p" color="text.secondary">
            {filledSlots}/{TOTAL_WEEK_SLOTS} meals planned
            {weekPantry.total > 0 && ` · have ${weekHaveCount}/${weekPantry.total} ingredients`}
          </Typography>
        </Box>
        <Chip
          icon={<FitnessCenterIcon />}
          label={mealCount > 0 ? `${weekProtein}g · ${proteinMealCount}/${mealCount}` : `${weekProtein}g`}
          aria-label={`${weekProtein}g protein, from ${proteinCounted}`}
          color="primary"
          size="small"
          sx={{ fontWeight: 700 }}
        />
        <IconButton onClick={(event) => openMenu(event, week.id)} aria-label={`Options for ${week.name}`}>
          <MoreVertIcon />
        </IconButton>
      </Box>

      <Header sx={{ display: { xs: 'none', sm: 'flex' } }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => setOpenWeekId(null)} sx={{ mb: 1 }}>
            Back to All Weeks
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h3" component="h1" sx={{ fontWeight: 700 }}>
              {week.name}
            </Typography>
            <Tooltip title="Rename" arrow>
              <IconButton onClick={() => startRename(week.id)} aria-label={`Rename ${week.name}`}>
                <DriveFileRenameOutlineIcon />
              </IconButton>
            </Tooltip>
          </Box>
          <Typography variant="body1" color="text.secondary">
            {filledSlots}/{TOTAL_WEEK_SLOTS} meals planned
          </Typography>
          {weekPantry.total > 0 && (
            <Tooltip title="Open the grocery list to see what's missing" arrow>
              <Chip
                icon={<KitchenIcon />}
                label={`You have ${weekHaveCount} of ${weekPantry.total} ingredients`}
                color={weekPantry.missing.length === 0 ? 'success' : 'warning'}
                variant="outlined"
                size="small"
                onClick={() => navigate('/grocery')}
                sx={{ mt: 1, fontWeight: 600 }}
              />
            </Tooltip>
          )}
        </Box>
        <Tooltip
          title="Your protein for the week: each meal once per slot. Only meals with a per-serving protein number count."
          arrow
        >
          <ProteinBadge>
            <FitnessCenterIcon />
            <Box>
              <Box>{weekProtein}g protein this week</Box>
              {mealCount > 0 && (
                <Box component="span" sx={{ display: 'block', fontSize: '0.75rem', fontWeight: 500, opacity: 0.85 }}>
                  From {proteinCounted} with protein numbers
                </Box>
              )}
            </Box>
          </ProteinBadge>
        </Tooltip>
      </Header>

      {filledSlots === 0 && (
        <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="body2" color="text.secondary">
            No meals planned for this week yet. Click an empty slot to pick a meal.
          </Typography>
        </Box>
      )}

      {/* Phone View - one day at a time */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {/* Day tabs stay at the top while you scroll */}
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 3,
            mx: { xs: -2, sm: -3 },
            px: { xs: 2, sm: 3 },
            pt: 1,
            pb: 1.5,
            bgcolor: 'background.default',
          }}
        >
          <Tabs
            value={phoneDay}
            onChange={(_, day: Day) => setPhoneDay(day)}
            variant="fullWidth"
            sx={{
              bgcolor: 'background.paper',
              borderRadius: 2,
              boxShadow: 1,
              '& .MuiTab-root': { minWidth: 0, px: 0.5, py: 1, minHeight: 56 },
            }}
          >
            {DAYS.map((day) => {
              const filled = PLANNER_SLOTS.filter((slot) => getSlotMeals(day, slot).length > 0).length;
              return (
                <Tab
                  key={day}
                  value={day}
                  aria-label={`${day}: ${filled} of ${PLANNER_SLOTS.length} planned`}
                  label={
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                      <Box component="span" sx={{ fontWeight: 600, textTransform: 'none', lineHeight: 1.2 }}>
                        {day.slice(0, 3)}
                      </Box>
                      {/* One dot per slot: breakfast, lunch, dinner. Filled when planned. */}
                      <Box component="span" sx={{ display: 'flex', gap: '3px' }}>
                        {PLANNER_SLOTS.map((slot) => (
                          <Box
                            key={slot}
                            component="span"
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              bgcolor: (theme) =>
                                getSlotMeals(day, slot).length > 0
                                  ? getMealTypeColor(theme, slot)
                                  : theme.palette.grey[300],
                            }}
                          />
                        ))}
                      </Box>
                    </Box>
                  }
                />
              );
            })}
          </Tabs>
        </Box>

        {/* Swipe left or right here to change the day */}
        <Box onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} sx={{ pt: 0.5 }}>
          <Grid container spacing={2}>
            {PLANNER_SLOTS.map((slot) => (
              <Grid item xs={12} sm={4} key={slot}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    mb: 1,
                    color: (theme) => getMealTypeColor(theme, slot),
                  }}
                >
                  {SLOT_ICONS[slot]}
                  <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                    {capitalize(slot)}
                  </Typography>
                </Box>
                {renderSlot(phoneDay, slot, true)}
              </Grid>
            ))}
          </Grid>
        </Box>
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
                <MealCell
                  key={`${day}-${slot}`}
                  {...dropHandlers(day, slot)}
                  sx={
                    dropTarget === `${day}-${slot}`
                      ? (theme) => ({
                          outline: `2px dashed ${theme.palette.primary.main}`,
                          outlineOffset: 2,
                          borderRadius: 1,
                        })
                      : undefined
                  }
                >
                  {renderSlot(day, slot)}
                </MealCell>
              ))}
            </Fragment>
          ))}
        </PlannerGrid>
      </Box>

      <MealDetailModal meal={selectedMeal} open={modalOpen} onClose={handleCloseModal} />

      <CookedDialog meal={cookedMeal} open={cookedMeal !== null} onClose={() => setCookedMeal(null)} />

      <MoveMealDialog
        target={moveTarget}
        canPlace={canPlace}
        onMove={(from, to) => {
          moveMeal(from, to);
          setMoveTarget(null);
        }}
        onCopy={(from, to) => {
          copyMeal(from, to);
          setMoveTarget(null);
        }}
        onClose={() => setMoveTarget(null)}
      />

      <MealPickerDialog
        open={pickerTarget !== null}
        day={pickerTarget?.day ?? null}
        slot={pickerTarget?.slot ?? null}
        currentMealNumber={pickerCurrentMeal}
        onPick={handlePick}
        onClose={() => setPickerTarget(null)}
      />

      {dialogs}
    </PageContainer>
  );
};
