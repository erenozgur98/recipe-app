import { createTheme, Theme } from '@mui/material/styles';
import type { MealType } from './data/meals';
import { DialogTransition } from './components/mobile';

declare module '@mui/material/styles' {
  interface Palette {
    breakfast: Palette['primary'];
    lunch: Palette['primary'];
    dinner: Palette['primary'];
    soup: Palette['primary'];
    side: Palette['primary'];
    dessert: Palette['primary'];
  }
  interface PaletteOptions {
    breakfast?: PaletteOptions['primary'];
    lunch?: PaletteOptions['primary'];
    dinner?: PaletteOptions['primary'];
    soup?: PaletteOptions['primary'];
    side?: PaletteOptions['primary'];
    dessert?: PaletteOptions['primary'];
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsColorOverrides {
    breakfast: true;
    lunch: true;
    dinner: true;
    soup: true;
    side: true;
    dessert: true;
  }
}

const theme = createTheme({
  palette: {
    primary: {
      main: '#2E7D32',
      light: '#4CAF50',
      dark: '#1B5E20',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#FF6F00',
      light: '#FF8F00',
      dark: '#E65100',
      contrastText: '#ffffff',
    },
    breakfast: {
      main: '#66BB6A',
      light: '#81C784',
      dark: '#43A047',
      contrastText: '#ffffff',
    },
    lunch: {
      main: '#42A5F5',
      light: '#64B5F6',
      dark: '#1E88E5',
      contrastText: '#ffffff',
    },
    dinner: {
      main: '#AB47BC',
      light: '#BA68C8',
      dark: '#8E24AA',
      contrastText: '#ffffff',
    },
    soup: {
      main: '#FF7043',
      light: '#FF8A65',
      dark: '#F4511E',
      contrastText: '#ffffff',
    },
    side: {
      main: '#26A69A',
      light: '#4DB6AC',
      dark: '#00897B',
      contrastText: '#ffffff',
    },
    dessert: {
      main: '#EC407A',
      light: '#F06292',
      dark: '#D81B60',
      contrastText: '#ffffff',
    },
    background: {
      default: '#FAFAFA',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#212121',
      secondary: '#616161',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h3: {
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    h4: {
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    h5: {
      fontSize: '1.1rem',
      fontWeight: 600,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 600,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.6,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          },
          // Touch screens: no lift, since a tap leaves the card stuck in its hover state.
          '@media (hover: none)': {
            '&:hover': {
              transform: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 500,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          borderRadius: 8,
          padding: '8px 20px',
          // Phones: less padding, so rows of buttons fit without wrapping.
          [t.breakpoints.down('sm')]: {
            padding: '6px 14px',
          },
        }),
        contained: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            // Touch screens: no shadow left behind after a tap.
            '@media (hover: none)': {
              boxShadow: 'none',
            },
          },
        },
      },
    },
    MuiDialog: {
      defaultProps: {
        TransitionComponent: DialogTransition,
      },
      styleOverrides: {
        // Phones: small popups sit at the bottom as full-width sheets. Full-screen popups are left as they are.
        root: ({ theme: t }) => ({
          [t.breakpoints.down('sm')]: {
            '& .MuiDialog-container': {
              alignItems: 'flex-end',
            },
            '& .MuiDialog-paper:not(.MuiDialog-paperFullScreen)': {
              margin: 0,
              width: '100%',
              maxWidth: '100%',
              maxHeight: 'calc(100% - 40px)',
              borderRadius: '16px 16px 0 0',
              paddingBottom: 'env(safe-area-inset-bottom)',
            },
          },
        }),
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiModal: {
      styleOverrides: {
        root: {
          '& .MuiBackdrop-root': {
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    },
  },
});

export const getMealTypeColor = (t: Theme, mealType: MealType): string => t.palette[mealType].main;

export default theme;
