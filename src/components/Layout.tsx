import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { alpha, styled } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button, { ButtonProps } from '@mui/material/Button';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import KitchenIcon from '@mui/icons-material/Kitchen';
import { BOTTOM_NAV_HEIGHT } from './mobile';

const StyledAppBar = styled(AppBar)(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  // Phones and small tablets navigate with the bottom tab bar, and each page shows its own title.
  [theme.breakpoints.down('md')]: {
    display: 'none',
  },
}));

const LogoLink = styled(Link)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  textDecoration: 'none',
  color: theme.palette.primary.main,
}));

const LogoText = styled(Typography)(({ theme }) => ({
  fontWeight: 700,
  fontSize: '1.5rem',
  [theme.breakpoints.down('md')]: {
    fontSize: '1.25rem',
  },
}));

interface NavButtonProps extends ButtonProps {
  active?: boolean;
}

const NavButton = styled(Button, {
  shouldForwardProp: (prop) => prop !== 'active',
})<NavButtonProps>(({ theme, active }) => ({
  marginLeft: theme.spacing(1),
  color: active ? theme.palette.primary.main : theme.palette.text.primary,
  fontWeight: active ? 600 : 500,
  borderBottom: active ? `2px solid ${theme.palette.primary.main}` : '2px solid transparent',
  borderRadius: 0,
  paddingBottom: theme.spacing(0.5),
  '&:hover': {
    backgroundColor: 'transparent',
    color: theme.palette.primary.main,
  },
}));

const MainContent = styled(Box)(({ theme }) => ({
  minHeight: 'calc(100vh - 64px)',
  backgroundColor: theme.palette.background.default,
  [theme.breakpoints.down('md')]: {
    minHeight: '100vh',
    // Room for the bottom tab bar, plus the iPhone home bar area.
    paddingBottom: `calc(${BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom))`,
  },
}));

const BottomBar = styled(Paper)(({ theme }) => ({
  position: 'fixed',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: theme.zIndex.appBar,
  paddingBottom: 'env(safe-area-inset-bottom)',
  borderRadius: 0,
  borderTop: `1px solid ${theme.palette.divider}`,
  // See-through white, so the page shows faintly behind it.
  backgroundColor: alpha(theme.palette.background.paper, 0.94),
  backdropFilter: 'saturate(180%) blur(12px)',
  WebkitBackdropFilter: 'saturate(180%) blur(12px)',
  [theme.breakpoints.up('md')]: {
    display: 'none',
  },
  '& .MuiBottomNavigation-root': {
    height: BOTTOM_NAV_HEIGHT,
    backgroundColor: 'transparent',
  },
  '& .MuiBottomNavigationAction-root': {
    minWidth: 0,
    color: theme.palette.text.secondary,
  },
  '& .MuiBottomNavigationAction-root.Mui-selected': {
    color: theme.palette.primary.main,
  },
  // Same label size whether selected or not, so the tabs don't jump.
  '& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected': {
    fontSize: '0.75rem',
    fontWeight: 600,
    marginTop: 4,
  },
  // The highlight behind the active tab's icon.
  '& .nav-pill': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 30,
    borderRadius: 15,
    transition: 'background-color 0.2s ease',
  },
  '& .Mui-selected .nav-pill': {
    backgroundColor: alpha(theme.palette.primary.main, 0.14),
  },
}));

interface NavItem {
  label: string;
  shortLabel: string;
  path: string;
  icon: React.ReactElement;
}

const navItems: NavItem[] = [
  { label: 'Weekly Plan', shortLabel: 'Plan', path: '/', icon: <CalendarMonthIcon /> },
  { label: 'Grocery List', shortLabel: 'Groceries', path: '/grocery', icon: <ShoppingCartIcon /> },
  { label: 'Pantry', shortLabel: 'Pantry', path: '/pantry', icon: <KitchenIcon /> },
  { label: 'All Recipes', shortLabel: 'Recipes', path: '/recipes', icon: <RestaurantMenuIcon /> },
];

export const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const activePath = navItems.find((item) => isActive(item.path))?.path ?? false;

  return (
    <>
      <StyledAppBar position="sticky" elevation={1}>
        <Toolbar>
          {/* Logo */}
          <LogoLink to="/">
            <RestaurantIcon />
            <LogoText>Weekly Eats</LogoText>
          </LogoLink>

          {/* Desktop Navigation */}
          <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' }, justifyContent: 'flex-end' }}>
            {navItems.map((item) => (
              <NavButton
                key={item.path}
                onClick={() => navigate(item.path)}
                active={isActive(item.path)}
                startIcon={item.icon}
              >
                {item.label}
              </NavButton>
            ))}
          </Box>
        </Toolbar>
      </StyledAppBar>

      <MainContent>
        <Outlet />
      </MainContent>

      {/* Phone Navigation */}
      <BottomBar elevation={0}>
        <BottomNavigation showLabels value={activePath} onChange={(_, path: string) => navigate(path)}>
          {navItems.map((item) => (
            <BottomNavigationAction
              key={item.path}
              label={item.shortLabel}
              value={item.path}
              icon={<span className="nav-pill">{item.icon}</span>}
            />
          ))}
        </BottomNavigation>
      </BottomBar>
    </>
  );
};
