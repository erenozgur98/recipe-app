import { useState } from 'react';
import { styled } from '@mui/material/styles';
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
import { useGroceryList } from '../hooks/useGroceryList';

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 900,
  margin: '0 auto',
}));

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(3),
  flexWrap: 'wrap',
  gap: theme.spacing(2),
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
  '&:hover': {
    backgroundColor: theme.palette.primary.dark,
  },
  transition: 'background-color 0.2s ease',
}));

const StyledListItem = styled(ListItem)<{ checked: boolean }>(({ theme, checked }) => ({
  backgroundColor: checked ? theme.palette.grey[50] : 'transparent',
  transition: 'background-color 0.2s ease',
}));

const ItemText = styled(ListItemText)<{ checked: boolean }>(({ checked }) => ({
  '& .MuiListItemText-primary': {
    textDecoration: checked ? 'line-through' : 'none',
    opacity: checked ? 0.6 : 1,
  },
}));

const EmptyState = styled(Box)(({ theme }) => ({
  textAlign: 'center',
  padding: theme.spacing(6),
  color: theme.palette.text.secondary,
}));

export const GroceryList = () => {
  const {
    groupedItems,
    toggleItem,
    clearChecked,
    resetAll,
    totalItems,
    checkedCount,
    remainingCount,
  } = useGroceryList();

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => new Set(groupedItems.map((g) => g.category))
  );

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
    setExpandedCategories(new Set(groupedItems.map((g) => g.category)));
  };

  const collapseAll = () => {
    setExpandedCategories(new Set());
  };

  const progress = totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0;

  return (
    <PageContainer>
      <Header>
        <Box>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ShoppingCartIcon sx={{ fontSize: 40 }} />
            Grocery List
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
            All ingredients for your weekly meal plan, organized by category
          </Typography>
        </Box>
      </Header>

      <Box sx={{ mb: 3 }}>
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

      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <ButtonGroup>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteSweepIcon />}
            onClick={clearChecked}
            disabled={checkedCount === 0}
          >
            Clear Checked
          </Button>
          <Button
            variant="outlined"
            startIcon={<RestartAltIcon />}
            onClick={resetAll}
            disabled={checkedCount === 0}
          >
            Reset All
          </Button>
        </ButtonGroup>

        <ToggleButtonGroup
          value={expandedCategories.size === groupedItems.length ? 'expanded' : expandedCategories.size === 0 ? 'collapsed' : 'partial'}
          exclusive
          onChange={(_, newValue) => {
            if (newValue === 'expanded') expandAll();
            else if (newValue === 'collapsed') collapseAll();
          }}
          size="small"
          disabled={groupedItems.length === 0}
        >
          <ToggleButton value="collapsed" aria-label="collapse all">
            <UnfoldLessIcon sx={{ mr: 0.5 }} />
            Collapsed
          </ToggleButton>
          <ToggleButton value="expanded" aria-label="expand all">
            <UnfoldMoreIcon sx={{ mr: 0.5 }} />
            Expanded
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {groupedItems.length === 0 ? (
        <EmptyState>
          <ShoppingCartIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6">No items in your grocery list</Typography>
          <Typography variant="body2">Add meals to your plan to populate the grocery list</Typography>
        </EmptyState>
      ) : (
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
                    sx={{ color: '#fff', p: 0 }}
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
                  sx={{
                    backgroundColor: allChecked ? 'success.main' : 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    fontWeight: 500,
                  }}
                />
              </CategoryHeader>
              <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                <List dense disablePadding>
                  {group.items.map((item, index) => (
                    <Box key={item.id}>
                      {index > 0 && <Divider />}
                      <StyledListItem checked={item.checked} disablePadding>
                        <ListItemButton onClick={() => toggleItem(item.id)}>
                          <ListItemIcon sx={{ minWidth: 40 }}>
                            <Checkbox
                              edge="start"
                              checked={item.checked}
                              tabIndex={-1}
                              disableRipple
                              color="primary"
                            />
                          </ListItemIcon>
                          <ItemText
                            checked={item.checked}
                            primary={
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>{item.name}</span>
                                <Typography
                                  component="span"
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{ fontWeight: 500 }}
                                >
                                  {item.amount} {item.unit}
                                </Typography>
                              </Box>
                            }
                          />
                        </ListItemButton>
                      </StyledListItem>
                    </Box>
                  ))}
                </List>
              </Collapse>
            </CategorySection>
          );
        })
      )}
    </PageContainer>
  );
};
