import { useState, useMemo } from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select, { SelectChangeEvent } from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import SortIcon from '@mui/icons-material/Sort';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import AddIcon from '@mui/icons-material/Add';
import Button from '@mui/material/Button';
import { MEAL_TYPES, MEAL_GROUPS, Meal, MealType, MealGroup, getMealGroups, isInGroup } from '../data/meals';
import { MealCard, MealRow } from '../components/MealCard';
import { useIsPhone } from '../components/mobile';
import { MealDetailModal } from '../components/MealDetailModal';
import { RecipeEditorDialog } from '../components/RecipeEditorDialog';
import { useAppData } from '../hooks/useAppData';

type SortOption = 'protein-high' | 'protein-low';

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 1400,
  margin: '0 auto',
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2.5, 2, 3),
  },
}));

const Header = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2),
  },
}));

const FilterBar = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  marginBottom: theme.spacing(3),
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(2),
  alignItems: 'center',
  // Phones: search on its own row, then the filters two per row.
  [theme.breakpoints.down('sm')]: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    alignItems: 'center',
    gap: theme.spacing(1.25),
    padding: theme.spacing(1.5),
    marginBottom: theme.spacing(2),
  },
}));

const FilterSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  flexWrap: 'wrap',
  // Phones: the selects sit straight in the filter bar's grid.
  [theme.breakpoints.down('sm')]: {
    display: 'contents',
    '& > .MuiSvgIcon-root': {
      display: 'none',
    },
  },
}));

const StyledSelect = styled(FormControl)(({ theme }) => ({
  minWidth: 180,
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.shape.borderRadius,
  },
  [theme.breakpoints.down('sm')]: {
    minWidth: 0,
    width: '100%',
  },
}));

const ResultsInfo = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing(2),
  flexWrap: 'wrap',
  gap: theme.spacing(1),
}));

// Per-serving numbers first, then whole-recipe numbers, then meals with no number.
const proteinTier = (meal: Meal): number => {
  if (meal.nutrition?.protein === undefined) return 2;
  return meal.nutrition.basis === 'per serving' ? 0 : 1;
};

const compareProtein = (a: Meal, b: Meal, direction: 1 | -1): number => {
  const tierDiff = proteinTier(a) - proteinTier(b);
  if (tierDiff !== 0) return tierDiff;
  const pa = a.nutrition?.protein ?? 0;
  const pb = b.nutrition?.protein ?? 0;
  return (pa - pb) * direction || a.number - b.number;
};

export const RecipesBrowser = () => {
  const { allMeals } = useAppData();
  const phone = useIsPhone();
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [groupFilter, setGroupFilter] = useState<MealGroup | 'all'>('all');
  const [mealTypeFilter, setMealTypeFilter] = useState<MealType | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('protein-high');
  const [search, setSearch] = useState('');

  const filteredMeals = useMemo(() => {
    let result = [...allMeals];

    // Matches meal names, ingredient names and group names, e.g. "tofu" finds every meal with tofu
    // and "salads" finds the Salads group.
    const query = search.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (meal) =>
          meal.name.toLowerCase().includes(query) ||
          meal.ingredients.some((ingredient) => ingredient.name.toLowerCase().includes(query)) ||
          getMealGroups(meal).some((group) => group.toLowerCase().includes(query))
      );
    }

    if (groupFilter !== 'all') {
      result = result.filter((meal) => isInGroup(meal, groupFilter));
    }

    if (mealTypeFilter !== 'all') {
      result = result.filter((meal) => meal.mealType === mealTypeFilter);
    }

    result.sort((a, b) => compareProtein(a, b, sortBy === 'protein-high' ? -1 : 1));

    return result;
  }, [allMeals, groupFilter, mealTypeFilter, sortBy, search]);

  const handleMealClick = (meal: Meal) => {
    setSelectedMeal(meal);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedMeal(null);
  };

  const handleGroupChange = (event: SelectChangeEvent) => {
    setGroupFilter(event.target.value as MealGroup | 'all');
  };

  const handleMealTypeChange = (event: SelectChangeEvent) => {
    setMealTypeFilter(event.target.value as MealType | 'all');
  };

  const handleSortChange = (event: SelectChangeEvent) => {
    setSortBy(event.target.value as SortOption);
  };

  const clearFilters = () => {
    setGroupFilter('all');
    setMealTypeFilter('all');
    setSearch('');
  };

  const hasActiveFilters = groupFilter !== 'all' || mealTypeFilter !== 'all' || search.trim() !== '';

  return (
    <PageContainer>
      <Header
        sx={{ display: 'flex', alignItems: { xs: 'center', sm: 'flex-end' }, justifyContent: 'space-between', gap: 2 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <RestaurantMenuIcon sx={{ fontSize: { xs: 28, md: 40 } }} />
            All Recipes
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5, display: { xs: 'none', sm: 'block' } }}>
            Browse and filter all recipes
          </Typography>
        </Box>
        {/* Phones: a short "New" next to the title instead of a full-width row */}
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setEditorOpen(true)}
          sx={{ flexShrink: 0 }}
        >
          {phone ? 'New' : 'New recipe'}
        </Button>
      </Header>

      <FilterBar elevation={1}>
        <TextField
          size="small"
          placeholder="Search recipes or ingredients"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ minWidth: { xs: 0, sm: 260 }, flexGrow: 1, maxWidth: { xs: 'none', sm: 400 }, gridColumn: '1 / -1' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
        />

        <FilterSection>
          <FilterListIcon color="action" />
          <StyledSelect size="small">
            <InputLabel>Group</InputLabel>
            <Select value={groupFilter} label="Group" onChange={handleGroupChange}>
              <MenuItem value="all">All Groups</MenuItem>
              {MEAL_GROUPS.map((group) => (
                <MenuItem key={group} value={group}>
                  {group}
                </MenuItem>
              ))}
            </Select>
          </StyledSelect>

          <StyledSelect size="small">
            <InputLabel>Meal Type</InputLabel>
            <Select value={mealTypeFilter} label="Meal Type" onChange={handleMealTypeChange}>
              <MenuItem value="all">All Meal Types</MenuItem>
              {MEAL_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </MenuItem>
              ))}
            </Select>
          </StyledSelect>
        </FilterSection>

        <FilterSection>
          <SortIcon color="action" />
          <StyledSelect size="small">
            <InputLabel>Sort By</InputLabel>
            <Select value={sortBy} label="Sort By" onChange={handleSortChange}>
              <MenuItem value="protein-high">Protein (High → Low)</MenuItem>
              <MenuItem value="protein-low">Protein (Low → High)</MenuItem>
            </Select>
          </StyledSelect>
        </FilterSection>

        {hasActiveFilters && (
          <Chip
            label="Clear filters"
            onClick={clearFilters}
            onDelete={clearFilters}
            size="small"
            color="error"
            variant="outlined"
            sx={{ justifySelf: { xs: 'start', sm: 'auto' } }}
          />
        )}
      </FilterBar>

      <ResultsInfo>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredMeals.length} of {allMeals.length} recipes
        </Typography>
      </ResultsInfo>

      {phone ? (
        // Phones: compact rows, so more recipes fit on screen.
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {filteredMeals.map((meal) => (
            <MealRow key={meal.id} meal={meal} onClick={() => handleMealClick(meal)} />
          ))}
        </Box>
      ) : (
        <Grid container spacing={{ xs: 2, sm: 3 }}>
          {filteredMeals.map((meal) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={meal.id}>
              <MealCard meal={meal} onClick={() => handleMealClick(meal)} />
            </Grid>
          ))}
        </Grid>
      )}

      {filteredMeals.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography variant="h6" color="text.secondary">
            No recipes match your filters
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your filters to see more recipes
          </Typography>
        </Box>
      )}

      <MealDetailModal meal={selectedMeal} open={modalOpen} onClose={handleCloseModal} />
      <RecipeEditorDialog open={editorOpen} onClose={() => setEditorOpen(false)} />
    </PageContainer>
  );
};
