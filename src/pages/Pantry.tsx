// What you have at home. Every grocery item, under its heading, marked Have, Low or Out.
import { useMemo, useState } from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import KitchenIcon from '@mui/icons-material/Kitchen';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { GroceryCategory } from '../data/grocery';
import { PantryStatus } from '../data/pantry';
import { useAppData } from '../hooks/useAppData';
import { getUsualOrder } from '../hooks/useGroceryList';

type PantryFilter = 'all' | PantryStatus | 'staples';

const FILTERS: { value: PantryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'have', label: 'Have' },
  { value: 'low', label: 'Low' },
  { value: 'out', label: 'Out' },
  { value: 'staples', label: 'Staples' },
];

const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  maxWidth: 900,
  margin: '0 auto',
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2.5, 2, 3),
  },
}));

const StatusButtons = styled(ToggleButtonGroup)(({ theme }) => ({
  '& .MuiToggleButton-root': {
    padding: theme.spacing(0.25, 1),
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'none',
    minWidth: 44,
  },
  '& .MuiToggleButton-root.Mui-selected[value="have"]': {
    backgroundColor: theme.palette.success.main,
    color: '#fff',
  },
  '& .MuiToggleButton-root.Mui-selected[value="low"]': {
    backgroundColor: theme.palette.warning.main,
    color: '#fff',
  },
  '& .MuiToggleButton-root.Mui-selected[value="out"]': {
    backgroundColor: theme.palette.error.main,
    color: '#fff',
  },
  // Touch screens: taller buttons.
  '@media (pointer: coarse)': {
    '& .MuiToggleButton-root': {
      padding: theme.spacing(0.75, 1),
    },
  },
}));

export const Pantry = () => {
  const { pantry, setPantryStatus, setStaple, customGroceryItems } = useAppData();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PantryFilter>('all');

  const allItems = useMemo(() => getUsualOrder(customGroceryItems), [customGroceryItems]);

  const counts = useMemo(() => {
    const result = { have: 0, low: 0, out: 0 };
    pantry.forEach((entry) => {
      result[entry.status] += 1;
    });
    return result;
  }, [pantry]);

  // Items that match the search and filter, grouped by heading.
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const byCategory = new Map<GroceryCategory, string[]>();
    allItems.forEach(({ name, category }) => {
      if (query && !name.toLowerCase().includes(query)) return;
      const entry = pantry.get(name);
      if (filter === 'staples' && !entry?.staple) return;
      if ((filter === 'have' || filter === 'low' || filter === 'out') && entry?.status !== filter) return;
      byCategory.set(category, [...(byCategory.get(category) ?? []), name]);
    });
    return Array.from(byCategory, ([category, names]) => ({ category, names }));
  }, [allItems, filter, pantry, search]);

  return (
    <PageContainer>
      <Box sx={{ mb: { xs: 2, sm: 3 } }}>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <KitchenIcon sx={{ fontSize: { xs: 28, md: 40 } }} />
          Pantry
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          What you have at home. Checking something off on the grocery list marks it Have. Mark it Low or Out and it
          goes on your grocery list. Stars are staples, like salt and oil: "Cooked it" leaves them alone.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
          <Chip size="small" color="success" label={`${counts.have} have`} />
          <Chip size="small" color="warning" label={`${counts.low} low`} />
          <Chip size="small" color="error" label={`${counts.out} out`} />
        </Box>
      </Box>

      {/* Search and filters stay at the top while you scroll */}
      <Box
        sx={{
          position: 'sticky',
          top: { xs: 0, md: 64 },
          zIndex: 3,
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          py: 1,
          mb: 1,
          bgcolor: 'background.default',
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Search items"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ bgcolor: 'background.paper' }}
        />
        <Box sx={{ display: 'flex', gap: 0.75, mt: 1, overflowX: 'auto', pb: 0.5 }}>
          {FILTERS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              onClick={() => setFilter(option.value)}
              color={filter === option.value ? 'primary' : 'default'}
              variant={filter === option.value ? 'filled' : 'outlined'}
              sx={{ flexShrink: 0 }}
            />
          ))}
        </Box>
      </Box>

      {groups.length === 0 ? (
        <Box sx={{ textAlign: 'center', p: 6, color: 'text.secondary' }}>
          <KitchenIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6">Nothing here</Typography>
          <Typography variant="body2">Try another search or filter.</Typography>
        </Box>
      ) : (
        groups.map((group) => (
          <Paper key={group.category} elevation={1} sx={{ mb: { xs: 1.5, sm: 2 }, overflow: 'hidden' }}>
            <ListSubheader
              component="div"
              disableSticky
              sx={{ fontWeight: 700, color: 'primary.dark', bgcolor: 'grey.50', lineHeight: '40px' }}
            >
              {group.category}
            </ListSubheader>
            <List dense disablePadding>
              {group.names.map((name, index) => {
                const entry = pantry.get(name);
                return (
                  <Box key={name}>
                    {index > 0 && <Divider />}
                    <ListItem sx={{ py: { xs: 0.75, sm: 0.5 }, gap: 1 }}>
                      <Tooltip title={entry?.staple ? 'Staple. Tap to unstar' : 'Mark as staple'} arrow>
                        <IconButton
                          edge="start"
                          size="small"
                          onClick={() => setStaple(name, !entry?.staple)}
                          aria-label={entry?.staple ? `${name} is a staple` : `Mark ${name} as a staple`}
                          sx={{ color: entry?.staple ? 'warning.main' : 'text.disabled' }}
                        >
                          {entry?.staple ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      <ListItemText
                        primary={name}
                        primaryTypographyProps={{
                          sx: {
                            fontSize: { xs: '1rem', sm: undefined },
                            color: entry ? 'text.primary' : 'text.secondary',
                          },
                        }}
                      />
                      <StatusButtons
                        size="small"
                        exclusive
                        value={entry?.status ?? null}
                        onChange={(_, status: PantryStatus | null) => {
                          if (status) setPantryStatus([name], status);
                        }}
                        aria-label={`${name} at home`}
                      >
                        <ToggleButton value="have">Have</ToggleButton>
                        <ToggleButton value="low">Low</ToggleButton>
                        <ToggleButton value="out">Out</ToggleButton>
                      </StatusButtons>
                    </ListItem>
                  </Box>
                );
              })}
            </List>
          </Paper>
        ))
      )}
    </PageContainer>
  );
};
