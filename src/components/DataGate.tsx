import { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Snackbar, Typography } from '@mui/material';
import { useAppData } from '../hooks/useAppData';
import { ABOVE_BOTTOM_NAV } from './mobile';

/** Shows a spinner until the saved data loads, an error if it can't, and a message when a save fails. */
export const DataGate = ({ children }: { children: ReactNode }) => {
  const { status, saveError, clearSaveError } = useAppData();

  if (status === 'loading') {
    return (
      <Box sx={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (status === 'error') {
    return (
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          p: 3,
          textAlign: 'center',
        }}
      >
        <Typography variant="h6">Couldn't load your meal plan</Typography>
        <Typography color="text.secondary">
          Check your connection, then reload. If your login ran out, reloading takes you to the sign-in page.
        </Typography>
        <Button variant="contained" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </Box>
    );
  }

  return (
    <>
      {children}
      <Snackbar
        open={saveError !== null}
        autoHideDuration={6000}
        onClose={clearSaveError}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: ABOVE_BOTTOM_NAV, md: 24 } }}
      >
        <Alert severity="error" variant="filled" onClose={clearSaveError} sx={{ width: '100%' }}>
          {saveError}
        </Alert>
      </Snackbar>
    </>
  );
};
