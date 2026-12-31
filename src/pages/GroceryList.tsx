import { ReactNode, useState } from 'react';
import { alpha, styled } from '@mui/material/styles';
import LinearProgress from '@mui/material/LinearProgress';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import UnfoldLessIcon from '@mui/icons-material/UnfoldLess';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import ListSubheader from '@mui/material/ListSubheader';
import StorefrontIcon from '@mui/icons-material/Storefront';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import AddIcon from '@mui/icons-material/Add';
import SettingsIcon from '@mui/icons-material/Settings';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import KitchenIcon from '@mui/icons-material/Kitchen';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import { useNavigate } from 'react-router-dom';
import {
  useGroceryList,
  GroceryItem,
  GroceryView,
  GroceryItemUse,
  StoreFilter,
  ALL_STORES,
  NO_STORE,
} from '../hooks/useGroceryList';
import { useAppData } from '../hooks/useAppData';
import { GROCERY_CATEGORIES } from '../data/grocery';
import { MAX_STORE_NAME_LENGTH } from '../data/stores';
import { StoresDialog } from '../components/StoresDialog';
import { AddGroceryItemDialog } from '../components/AddGroceryItemDialog';
import { StoreOrderDialog } from '../components/StoreOrderDialog';

// Which store this device last filtered by. Only a view setting, so it stays in the browser.
const CURRENT_STORE_KEY = 'weekly-eats-current-store';
// Headings on or off for "All stores" and "No store yet". A picked store saves its own setting to the account.
const HEADINGS_KEY = 'weekly-eats-show-headings';

const readHeadings = (): Record<string, boolean> => {
  try {
    const parsed = JSON.parse(localStorage.getItem(HEADINGS_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};
// Picking this in the store dropdown opens the store manager instead of filtering.
const MANAGE_STORES = '__manage';

// Like "2 eggs (Breakfast tacos ×2)". The count shows only when it's more than 1.
const formatUse = (use: GroceryItemUse): string => {
  const meal = use.portions > 1 ? `${use.mealName} ×${use.portions}` : use.mealName;
  return use.quantity ? `${use.quantity} (${meal})` : meal;
};

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 900,
  margin: '0 auto',
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2.5, 2, 3),
  },
}));

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(3),
  flexWrap: 'wrap',
  gap: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2),
  },
}));

const StatsBar = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'center',
  flexWrap: 'wrap',
}));

const StatChip = styled(Chip)(({ theme }) => ({
  fontWeight: 600,
  fontSize: '0.9rem',
  padding: theme.spacing(0.5, 1),
}));

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
  flexWrap: 'wrap',
}));

const CategorySection = styled(Paper)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  borderRadius: theme.shape.borderRadius,
  overflow: 'hidden',
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(1.5),
  },
}));

const CategoryHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
  backgroundColor: theme.palette.primary.main,
  color: '#fff',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  cursor: 'pointer',
  userSelect: 'none',
  transition: 'background-color 0.2s ease',
  // Only on devices with a real hover, so the color doesn't stick after a tap.
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  // Phones: a light header instead of a solid green bar.
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.25, 1.5),
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
    color: theme.palette.primary.dark,
    '@media (hover: hover)': {
      '&:hover': {
        backgroundColor: alpha(theme.palette.primary.main, 0.14),
      },
    },
  },
}));

const StyledListItem = styled(ListItem)<{ checked: boolean }>(({ theme, checked }) => ({
  backgroundColor: checked ? theme.palette.grey[50] : 'transparent',
  transition: 'background-color 0.2s ease',
}));

const ItemText = styled(ListItemText)<{ checked: boolean }>(({ theme, checked }) => ({
  '& .MuiListItemText-primary': {
    textDecoration: checked ? 'line-through' : 'none',
    opacity: checked ? 0.6 : 1,
    // Phones: bigger text, easier to read in the store.
    [theme.breakpoints.down('sm')]: {
      fontSize: '1rem',
    },
  },
}));

const EmptyState = styled(Box)(({ theme }) => ({
  textAlign: 'center',
  padding: theme.spacing(6),
  color: theme.palette.text.secondary,
}));

interface PantrySectionProps {
  title: string;
  note: string;
  count: number;
  children: ReactNode;
  /** Sections with onToggle can fold away. The others are always open. */
  open?: boolean;
  onToggle?: () => void;
  /** Grey instead of orange, for things you don't need to buy. */
  muted?: boolean;
}

// The pantry sections under the Planned meals list: Restock, Maybe and Already have.
const PantrySection = ({ title, note, count, children, open = true, onToggle, muted = false }: PantrySectionProps) => (
  <CategorySection elevation={1}>
    <Box
      onClick={onToggle}
      sx={{
        px: 2,
        py: 1.25,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        bgcolor: (theme) => alpha(muted ? theme.palette.grey[500] : theme.palette.warning.main, 0.12),
        cursor: onToggle ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
        <KitchenIcon fontSize="small" color={muted ? 'action' : 'warning'} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
            {title}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {note}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Chip label={count} size="small" />
        {onToggle && (open ? <ExpandLessIcon /> : <ExpandMoreIcon />)}
      </Box>
    </Box>
    <Collapse in={open} timeout="auto" unmountOnExit>
      <List dense disablePadding>
        {children}
      </List>
    </Collapse>
  </CategorySection>
);

export const GroceryList = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<GroceryView>('week');
  const {
    weeks,
    currentWeekId,
    setCurrentWeekId,
    stores,
    addStore,
    setItemInStore,
    setStoreShowCategories,
    ownItems,
    deleteGroceryItem,
    setPantryStatus,
    setWeekItem,
  } = useAppData();
  const currentWeek = weeks.find((week) => week.id === currentWeekId);
  const currentWeekName = currentWeek?.name ?? 'this week';

  const [storedStore, setStoredStore] = useState<StoreFilter>(
    () => localStorage.getItem(CURRENT_STORE_KEY) ?? ALL_STORES
  );
  // Falls back to all stores if the saved one was deleted.
  const storeFilter: StoreFilter =
    storedStore === ALL_STORES || storedStore === NO_STORE || stores.some((store) => store.id === storedStore)
      ? storedStore
      : ALL_STORES;
  const currentStore = stores.find((store) => store.id === storeFilter);
  const setStoreFilter = (value: StoreFilter) => {
    setStoredStore(value);
    localStorage.setItem(CURRENT_STORE_KEY, value);
  };

  const [localHeadings, setLocalHeadings] = useState<Record<string, boolean>>(readHeadings);
  const showCategories = currentStore ? currentStore.showCategories : localHeadings[storeFilter] ?? true;
  const setShowCategories = (show: boolean) => {
    if (currentStore) {
      setStoreShowCategories(currentStore.id, show);
      return;
    }
    const next = { ...localHeadings, [storeFilter]: show };
    setLocalHeadings(next);
    localStorage.setItem(HEADINGS_KEY, JSON.stringify(next));
  };

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [storesDialogOpen, setStoresDialogOpen] = useState(false);
  // The item whose store menu is open, and where the menu sits.
  const [storeMenu, setStoreMenu] = useState<{ anchor: HTMLElement; item: string } | null>(null);
  // Making a new store from an item's menu: the item, and the name being typed.
  const [newStoreFor, setNewStoreFor] = useState<string | null>(null);
  const [newStoreName, setNewStoreName] = useState('');

  const createStoreForItem = () => {
    if (!newStoreFor) return;
    const id = addStore(newStoreName);
    if (!id) return;
    setItemInStore(id, newStoreFor, true);
    setNewStoreFor(null);
    setNewStoreName('');
  };

  const storeNames = (storeIds: string[]) =>
    storeIds
      .map((id) => stores.find((store) => store.id === id)?.name)
      .filter(Boolean)
      .join(', ');

  const {
    groupedItems,
    flatItems,
    restockItems,
    maybeItems,
    haveItems,
    toggleItem,
    clearChecked,
    resetAll,
    totalItems,
    checkedCount,
    remainingCount,
    plannedMealCount,
  } = useGroceryList(view, currentWeekId, storeFilter);
  // Restock starts open, since those are things to buy. "Already have" starts folded away.
  const [restockOpen, setRestockOpen] = useState(true);
  const [maybeOpen, setMaybeOpen] = useState(true);
  const [haveOpen, setHaveOpen] = useState(false);
  const nothingToShow =
    groupedItems.length === 0 && restockItems.length === 0 && maybeItems.length === 0 && haveItems.length === 0;

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => new Set(GROCERY_CATEGORIES)
  );

  // Everything on screen that folds: the headings (when shown) and the pantry sections.
  const foldOpenStates = [
    ...(showCategories ? groupedItems.map((g) => expandedCategories.has(g.category)) : []),
    ...(restockItems.length > 0 ? [restockOpen] : []),
    ...(maybeItems.length > 0 ? [maybeOpen] : []),
    ...(haveItems.length > 0 ? [haveOpen] : []),
  ];
  const hasFoldable = foldOpenStates.length > 0;
  const allExpanded = foldOpenStates.every(Boolean);
  const noneExpanded = foldOpenStates.every((open) => !open);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedCategories((prev) => new Set([...Array.from(prev), ...groupedItems.map((g) => g.category)]));
    setRestockOpen(true);
    setMaybeOpen(true);
    setHaveOpen(true);
  };

  const collapseAll = () => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      groupedItems.forEach((g) => next.delete(g.category));
      return next;
    });
    setRestockOpen(false);
    setMaybeOpen(false);
    setHaveOpen(false);
  };

  const progress = totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0;

  const renderItem = (item: GroceryItem, index: number) => {
    const usesText = [...(item.addedToWeek ? ['Added by you'] : []), ...item.uses.map(formatUse)].join(' · ');
    // Only in the all-stores view. In a single store's view every item is at that store.
    const storesText = storeFilter === ALL_STORES ? storeNames(item.storeIds) : '';
    // In the "Already have" section every item is in the pantry, so it doesn't need saying.
    const pantryText =
      item.pantryStatus === 'low'
        ? 'Running low'
        : item.pantryStatus === 'out'
          ? 'Out at home'
          : item.pantryStatus === 'have' && item.section !== 'have'
            ? 'In pantry'
            : '';
    return (
      <Box key={item.id}>
        {index > 0 && <Divider />}
        <StyledListItem
          checked={item.checked}
          disablePadding
          secondaryAction={
            item.section === 'have' ? (
              <Button size="small" onClick={() => setPantryStatus([item.name], 'out')}>
                Need more
              </Button>
            ) : (
              <IconButton
                edge="end"
                aria-label={`stores for ${item.name}`}
                onClick={(event) => setStoreMenu({ anchor: event.currentTarget, item: item.name })}
                color={item.storeIds.length > 0 ? 'primary' : 'default'}
              >
                {item.storeIds.length > 0 ? <StorefrontIcon /> : <StorefrontOutlinedIcon />}
              </IconButton>
            )
          }
          sx={item.section === 'have' ? { '& .MuiListItemButton-root': { pr: 12 } } : undefined}
        >
          <ListItemButton onClick={() => toggleItem(item.id)} sx={{ py: { xs: 1, sm: 0.5 } }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Checkbox edge="start" checked={item.checked} tabIndex={-1} disableRipple color="primary" />
            </ListItemIcon>
            <ItemText
              checked={item.checked}
              primary={item.name}
              secondary={
                usesText || storesText || pantryText ? (
                  <>
                    {usesText && (
                      <Box component="span" sx={{ display: 'block' }}>
                        {usesText}
                      </Box>
                    )}
                    {pantryText && (
                      <Box
                        component="span"
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                          color: item.pantryStatus === 'have' ? 'success.main' : 'warning.dark',
                        }}
                      >
                        <KitchenIcon sx={{ fontSize: 14 }} />
                        {pantryText}
                      </Box>
                    )}
                    {storesText && (
                      <Box
                        component="span"
                        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'primary.main' }}
                      >
                        <StorefrontIcon sx={{ fontSize: 14 }} />
                        {storesText}
                      </Box>
                    )}
                  </>
                ) : undefined
              }
            />
          </ListItemButton>
        </StyledListItem>
      </Box>
    );
  };

  const menuItemIsOwn = storeMenu ? ownItems.some((item) => item.name === storeMenu.item) : false;
  const menuItemOnWeek = storeMenu !== null && view === 'week' && !!currentWeek?.items.includes(storeMenu.item);

  return (
    <PageContainer>
      <Header>
        <Box>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ShoppingCartIcon sx={{ fontSize: { xs: 28, md: 40 } }} />
            Grocery List
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5, display: { xs: 'none', sm: 'block' } }}>
            {view === 'week'
              ? `Ingredients for the meals in ${currentWeekName}, organized by category`
              : `The full grocery list, organized by category. Checkmarks are saved with ${currentWeekName}.`}
            {currentStore && ` Showing what you get at ${currentStore.name}.`}
            {storeFilter === NO_STORE && ' Showing items not marked for any store.'}
          </Typography>
        </Box>
        <Box
          sx={{
            // Phones: Week and Store side by side, Planned/Full below.
            display: { xs: 'grid', sm: 'flex' },
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: 1,
            alignItems: { xs: 'stretch', sm: 'center' },
            width: { xs: '100%', sm: 'auto' },
          }}
        >
          <TextField
            select
            size="small"
            label="Week"
            value={currentWeekId ?? ''}
            onChange={(event) => setCurrentWeekId(event.target.value)}
            sx={{ minWidth: { xs: 0, sm: 160 } }}
          >
            {weeks.map((week) => (
              <MenuItem key={week.id} value={week.id}>
                {week.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Store"
            value={storeFilter}
            onChange={(event) => {
              if (event.target.value === MANAGE_STORES) setStoresDialogOpen(true);
              else setStoreFilter(event.target.value);
            }}
            sx={{ minWidth: { xs: 0, sm: 160 } }}
          >
            <MenuItem value={ALL_STORES}>All stores</MenuItem>
            {stores.map((store) => (
              <MenuItem key={store.id} value={store.id}>
                {store.name}
              </MenuItem>
            ))}
            <MenuItem value={NO_STORE}>No store yet</MenuItem>
            <MenuItem value={MANAGE_STORES} sx={{ borderTop: 1, borderColor: 'divider' }}>
              <SettingsIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
              {stores.length === 0 ? 'Add stores' : 'Manage stores'}
            </MenuItem>
          </TextField>
          <ToggleButtonGroup
            value={view}
            exclusive
            onChange={(_, newView: GroceryView | null) => {
              if (newView) setView(newView);
            }}
            size="small"
            color="primary"
            sx={{ gridColumn: '1 / -1', '& .MuiToggleButton-root': { flex: { xs: 1, sm: 'initial' } } }}
          >
            <ToggleButton value="week">Planned meals</ToggleButton>
            <ToggleButton value="all">Full list</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Header>

      {/* Phones: progress stays at the top while you shop */}
      <Box
        sx={{
          display: { xs: 'block', sm: 'none' },
          position: 'sticky',
          top: 0,
          zIndex: 3,
          mx: -2,
          px: 2,
          py: 1,
          mb: 1,
          bgcolor: 'background.default',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {remainingCount} left to get
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {checkedCount} of {totalItems} checked
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{ height: 6, borderRadius: 3, '& .MuiLinearProgress-bar': { borderRadius: 3 } }}
        />
      </Box>

      <Box sx={{ mb: 3, display: { xs: 'none', sm: 'block' } }}>
        <StatsBar>
          <StatChip
            icon={<ShoppingCartIcon />}
            label={`${remainingCount} items remaining`}
            color="primary"
          />
          <StatChip
            icon={<CheckCircleIcon />}
            label={`${checkedCount} checked`}
            color="success"
            variant="outlined"
          />
          <Chip
            label={`${progress}% complete`}
            size="small"
            sx={{ fontWeight: 500 }}
          />
        </StatsBar>
      </Box>

      <Box
        sx={{
          mb: { xs: 2, sm: 3 },
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <ButtonGroup>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteSweepIcon />}
            onClick={clearChecked}
            disabled={checkedCount === 0}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Clear Checked
            </Box>
            {/* Phones: one button, since Clear Checked and Reset All do the same thing */}
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
              Uncheck all
            </Box>
          </Button>
          <Button
            variant="outlined"
            startIcon={<RestartAltIcon />}
            onClick={resetAll}
            disabled={checkedCount === 0}
            sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
          >
            Reset All
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setAddItemOpen(true)}>
            Add item
          </Button>
          {currentStore && (
            <Button variant="outlined" startIcon={<SwapVertIcon />} onClick={() => setOrderOpen(true)}>
              Reorder
            </Button>
          )}
        </ButtonGroup>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FormControlLabel
            control={
              <Switch size="small" checked={showCategories} onChange={(event) => setShowCategories(event.target.checked)} />
            }
            label="Headings"
            sx={{ mr: 0, '& .MuiFormControlLabel-label': { fontSize: '0.875rem' } }}
          />
          <ToggleButtonGroup
            value={allExpanded ? 'expanded' : noneExpanded ? 'collapsed' : 'partial'}
            exclusive
            onChange={(_, newValue) => {
              if (newValue === 'expanded') expandAll();
              else if (newValue === 'collapsed') collapseAll();
            }}
            size="small"
            sx={{ display: hasFoldable ? 'inline-flex' : 'none' }}
          >
            <ToggleButton value="collapsed" aria-label="collapse all">
              <UnfoldLessIcon sx={{ mr: { xs: 0, sm: 0.5 } }} />
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                Collapsed
              </Box>
            </ToggleButton>
            <ToggleButton value="expanded" aria-label="expand all">
              <UnfoldMoreIcon sx={{ mr: { xs: 0, sm: 0.5 } }} />
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                Expanded
              </Box>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {nothingToShow ? (
        <EmptyState>
          <ShoppingCartIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          {view === 'week' && plannedMealCount === 0 ? (
            <>
              <Typography variant="h6">No meals planned in {currentWeekName} yet</Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Pick meals for this week to see what to buy, or choose another week above.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Button variant="contained" onClick={() => navigate('/')}>
                  Plan your week
                </Button>
                <Button variant="outlined" onClick={() => setView('all')}>
                  Show full list
                </Button>
              </Box>
            </>
          ) : storeFilter !== ALL_STORES ? (
            <>
              <Typography variant="h6">
                {currentStore ? `Nothing to get at ${currentStore.name}` : 'Every item has a store'}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                {currentStore
                  ? 'Tap the store button next to an item (under All stores) to say you get it here.'
                  : 'Nice. Everything on this list is marked for a store.'}
              </Typography>
              <Button variant="outlined" onClick={() => setStoreFilter(ALL_STORES)}>
                Show all stores
              </Button>
            </>
          ) : (
            <>
              <Typography variant="h6">No items in your grocery list</Typography>
              <Typography variant="body2">The grocery list is empty</Typography>
            </>
          )}
        </EmptyState>
      ) : showCategories ? (
        groupedItems.map((group) => {
          const groupCheckedCount = group.items.filter((item) => item.checked).length;
          const allChecked = groupCheckedCount === group.items.length;
          const isExpanded = expandedCategories.has(group.category);

          return (
            <CategorySection key={group.category} elevation={1}>
              <CategoryHeader onClick={() => toggleCategory(group.category)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <IconButton
                    size="small"
                    sx={{ color: 'inherit', p: 0 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCategory(group.category);
                    }}
                  >
                    {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  </IconButton>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {group.category}
                  </Typography>
                </Box>
                <Chip
                  label={allChecked ? 'Done!' : `${group.items.length - groupCheckedCount}/${group.items.length}`}
                  size="small"
                  sx={(theme) => ({
                    backgroundColor: allChecked ? theme.palette.success.main : 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    fontWeight: 500,
                    // Phones: the header is light, so the count needs dark text.
                    [theme.breakpoints.down('sm')]: allChecked
                      ? {}
                      : {
                          backgroundColor: alpha(theme.palette.primary.main, 0.12),
                          color: theme.palette.primary.dark,
                        },
                  })}
                />
              </CategoryHeader>
              <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                <List dense disablePadding>
                  {group.items.map(renderItem)}
                </List>
              </Collapse>
            </CategorySection>
          );
        })
      ) : (
        // Headings off: one list, in the store's order if it has one.
        flatItems.length > 0 && (
          <CategorySection elevation={1}>
            <List dense disablePadding>
              {flatItems.map(renderItem)}
            </List>
          </CategorySection>
        )
      )}

      {/* Planned meals only: extra sections from the pantry */}
      {restockItems.length > 0 && (
        <PantrySection
          title="Restock"
          note="Marked out in your pantry"
          count={restockItems.filter((item) => !item.checked).length}
          open={restockOpen}
          onToggle={() => setRestockOpen((prev) => !prev)}
        >
          {restockItems.map(renderItem)}
        </PantrySection>
      )}
      {maybeItems.length > 0 && (
        <PantrySection
          title="Maybe"
          note="Running low at home"
          count={maybeItems.filter((item) => !item.checked).length}
          open={maybeOpen}
          onToggle={() => setMaybeOpen((prev) => !prev)}
        >
          {maybeItems.map(renderItem)}
        </PantrySection>
      )}
      {haveItems.length > 0 && (
        <PantrySection
          title="Already have"
          note="Your meals use these and your pantry has them"
          count={haveItems.length}
          open={haveOpen}
          onToggle={() => setHaveOpen((prev) => !prev)}
          muted
        >
          {haveItems.map(renderItem)}
        </PantrySection>
      )}

      <Menu
        anchorEl={storeMenu?.anchor ?? null}
        open={storeMenu !== null}
        onClose={() => setStoreMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <ListSubheader sx={{ lineHeight: '36px' }}>Where do you get {storeMenu?.item}?</ListSubheader>
        {stores.map((store) => {
          const inStore = storeMenu ? store.items.includes(storeMenu.item) : false;
          return (
            <MenuItem
              key={store.id}
              dense
              onClick={() => {
                if (storeMenu) setItemInStore(store.id, storeMenu.item, !inStore);
              }}
            >
              <Checkbox edge="start" size="small" checked={inStore} tabIndex={-1} disableRipple sx={{ py: 0 }} />
              {store.name}
            </MenuItem>
          );
        })}
        {stores.length > 0 && <Divider />}
        <MenuItem
          dense
          onClick={() => {
            if (storeMenu) setNewStoreFor(storeMenu.item);
            setStoreMenu(null);
          }}
        >
          <AddIcon fontSize="small" sx={{ mr: 1 }} />
          New store
        </MenuItem>
        {(menuItemOnWeek || menuItemIsOwn) && <Divider />}
        {menuItemOnWeek && (
          <MenuItem
            dense
            onClick={() => {
              if (storeMenu && currentWeek) setWeekItem(currentWeek.id, storeMenu.item, false);
              setStoreMenu(null);
            }}
          >
            <RemoveCircleOutlineIcon fontSize="small" sx={{ mr: 1 }} />
            Remove from {currentWeekName}
          </MenuItem>
        )}
        {menuItemIsOwn && (
          <MenuItem
            dense
            onClick={() => {
              if (storeMenu) deleteGroceryItem(storeMenu.item);
              setStoreMenu(null);
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} />
            Delete item
          </MenuItem>
        )}
      </Menu>

      <Dialog open={newStoreFor !== null} onClose={() => setNewStoreFor(null)} fullWidth maxWidth="xs">
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            createStoreForItem();
          }}
        >
          <DialogTitle>New store</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              size="small"
              placeholder="e.g. Trader Joe's"
              value={newStoreName}
              onChange={(event) => setNewStoreName(event.target.value)}
              inputProps={{ maxLength: MAX_STORE_NAME_LENGTH }}
              helperText={newStoreFor ? `${newStoreFor} will be marked for this store` : undefined}
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setNewStoreFor(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={!newStoreName.trim()}>
              Create
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <StoresDialog open={storesDialogOpen} onClose={() => setStoresDialogOpen(false)} />
      <AddGroceryItemDialog
        open={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        store={currentStore}
        week={currentWeek}
        addToWeekByDefault={view === 'week'}
      />
      <StoreOrderDialog open={orderOpen} onClose={() => setOrderOpen(false)} store={currentStore} />
    </PageContainer>
  );
};
