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
import FilterListIcon from '@mui/icons-material/FilterList';
import SortIcon from '@mui/icons-material/Sort';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import StarIcon from '@mui/icons-material/Star';
import { meals, DAYS, MEAL_TYPES, getAllTags, Meal, Day, MealType } from '../data/meals';
import { MealCard } from '../components/MealCard';
import { MealDetailModal } from '../components/MealDetailModal';

type SortOption = 'protein-high' | 'protein-low' | 'time-fast' | 'time-slow' | 'difficulty';

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 1400,
  margin: '0 auto',
}));

const Header = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
}));

const FilterBar = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  marginBottom: theme.spacing(3),
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(2),
  alignItems: 'center',
}));

const FilterSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  flexWrap: 'wrap',
}));

const TagChipsContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
  maxWidth: 500,
}));

const StyledSelect = styled(FormControl)(({ theme }) => ({
  minWidth: 150,
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.shape.borderRadius,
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

const BonusSection = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(4),
  padding: theme.spacing(3),
  backgroundColor: theme.palette.secondary.light + '15',
  borderRadius: theme.shape.borderRadius * 2,
  border: `2px dashed ${theme.palette.secondary.main}`,
}));

const BonusHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(2),
}));

export const RecipesBrowser = () => {
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dayFilter, setDayFilter] = useState<Day | 'all'>('all');
  const [mealTypeFilter, setMealTypeFilter] = useState<MealType | 'all'>('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('protein-high');

  const allTags = getAllTags();

  const filteredMeals = useMemo(() => {
    let result = meals.filter((meal) => !meal.isBonus);

    if (dayFilter !== 'all') {
      result = result.filter((meal) => meal.day === dayFilter);
    }

    if (mealTypeFilter !== 'all') {
      result = result.filter((meal) => meal.mealType === mealTypeFilter);
    }

    if (tagFilter) {
      result = result.filter((meal) => meal.tags.includes(tagFilter));
    }

    // Sort
    switch (sortBy) {
      case 'protein-high':
        result.sort((a, b) => b.protein - a.protein);
        break;
      case 'protein-low':
        result.sort((a, b) => a.protein - b.protein);
        break;
      case 'time-fast':
        result.sort((a, b) => a.cookTime - b.cookTime);
        break;
      case 'time-slow':
        result.sort((a, b) => b.cookTime - a.cookTime);
        break;
      case 'difficulty':
        const difficultyOrder = { easy: 0, medium: 1, hard: 2 };
        result.sort((a, b) => difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty]);
        break;
    }

    return result;
  }, [dayFilter, mealTypeFilter, tagFilter, sortBy]);

  const bonusRecipes = meals.filter((meal) => meal.isBonus);

  const handleMealClick = (meal: Meal) => {
    setSelectedMeal(meal);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedMeal(null);
  };

  const handleDayChange = (event: SelectChangeEvent) => {
    setDayFilter(event.target.value as Day | 'all');
  };

  const handleMealTypeChange = (event: SelectChangeEvent) => {
    setMealTypeFilter(event.target.value as MealType | 'all');
  };

  const handleSortChange = (event: SelectChangeEvent) => {
    setSortBy(event.target.value as SortOption);
  };

  const handleTagClick = (tag: string) => {
    setTagFilter(tagFilter === tag ? null : tag);
  };

  const clearFilters = () => {
    setDayFilter('all');
    setMealTypeFilter('all');
    setTagFilter(null);
  };

  const hasActiveFilters = dayFilter !== 'all' || mealTypeFilter !== 'all' || tagFilter !== null;

  return (
    <PageContainer>
      <Header>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <RestaurantMenuIcon sx={{ fontSize: 40 }} />
          All Recipes
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
          Browse, filter, and discover all recipes in your meal plan
        </Typography>
      </Header>

      <FilterBar elevation={1}>
        <FilterSection>
          <FilterListIcon color="action" />
          <StyledSelect size="small">
            <InputLabel>Day</InputLabel>
            <Select value={dayFilter} label="Day" onChange={handleDayChange}>
              <MenuItem value="all">All Days</MenuItem>
              {DAYS.map((day) => (
                <MenuItem key={day} value={day}>
                  {day}
                </MenuItem>
              ))}
            </Select>
          </StyledSelect>

          <StyledSelect size="small">
            <InputLabel>Meal Type</InputLabel>
            <Select value={mealTypeFilter} label="Meal Type" onChange={handleMealTypeChange}>
              <MenuItem value="all">All Meals</MenuItem>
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
              <MenuItem value="time-fast">Cook Time (Fast → Slow)</MenuItem>
              <MenuItem value="time-slow">Cook Time (Slow → Fast)</MenuItem>
              <MenuItem value="difficulty">Difficulty (Easy First)</MenuItem>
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
          />
        )}
      </FilterBar>

      <Box sx={{ mb: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Filter by tag:
        </Typography>
        <TagChipsContainer>
          {allTags.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              size="small"
              onClick={() => handleTagClick(tag)}
              color={tagFilter === tag ? 'primary' : 'default'}
              variant={tagFilter === tag ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer' }}
            />
          ))}
        </TagChipsContainer>
      </Box>

      <ResultsInfo>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredMeals.length} of {meals.filter((m) => !m.isBonus).length} recipes
        </Typography>
      </ResultsInfo>

      <Grid container spacing={3}>
        {filteredMeals.map((meal) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={meal.id}>
            <MealCard meal={meal} onClick={() => handleMealClick(meal)} />
          </Grid>
        ))}
      </Grid>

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

      {/* Bonus Recipes Section */}
      {bonusRecipes.length > 0 && (
        <BonusSection>
          <BonusHeader>
            <StarIcon sx={{ color: 'secondary.main' }} />
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Bonus Recipes
            </Typography>
          </BonusHeader>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Extra recipes not included in the weekly plan
          </Typography>
          <Grid container spacing={3}>
            {bonusRecipes.map((meal) => (
              <Grid item xs={12} sm={6} md={4} key={meal.id}>
                <MealCard meal={meal} onClick={() => handleMealClick(meal)} />
              </Grid>
            ))}
          </Grid>
        </BonusSection>
      )}

      <MealDetailModal meal={selectedMeal} open={modalOpen} onClose={handleCloseModal} />
    </PageContainer>
  );
};
