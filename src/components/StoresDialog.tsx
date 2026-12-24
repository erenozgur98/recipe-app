// Add, rename and delete grocery stores.
import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useAppData } from '../hooks/useAppData';
import { MAX_STORES, MAX_STORE_NAME_LENGTH, Store } from '../data/stores';

interface StoresDialogProps {
  open: boolean;
  onClose: () => void;
}

// A name field that saves when you leave it or press Enter.
const StoreRow = ({ store, onDelete }: { store: Store; onDelete: () => void }) => {
  const { renameStore } = useAppData();
  const [name, setName] = useState(store.name);

  useEffect(() => setName(store.name), [store.name]);

  const commit = () => {
    if (name.trim() && name.trim() !== store.name) renameStore(store.id, name);
    else setName(store.name);
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <TextField
        fullWidth
        size="small"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
        }}
        inputProps={{ maxLength: MAX_STORE_NAME_LENGTH }}
        helperText={`${store.items.length} item${store.items.length === 1 ? '' : 's'}`}
      />
      <IconButton aria-label={`delete ${store.name}`} onClick={onDelete} sx={{ mb: 2.5 }}>
        <DeleteOutlineIcon />
      </IconButton>
    </Box>
  );
};

export const StoresDialog = ({ open, onClose }: StoresDialogProps) => {
  const { stores, addStore, deleteStore } = useAppData();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [newName, setNewName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Store | null>(null);

  const handleAdd = () => {
    if (addStore(newName)) setNewName('');
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" fullScreen={isPhone}>
        <DialogTitle sx={{ pr: 6 }}>
          Your stores
          <IconButton onClick={onClose} size="small" aria-label="close" sx={{ position: 'absolute', right: 12, top: 12 }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tap the store button next to any grocery item to say where you pick it up. Then pick a store at the top
            of the list to see only what to get there.
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {stores.map((store) => (
              <StoreRow key={store.id} store={store} onDelete={() => setConfirmDelete(store)} />
            ))}
          </Box>

          {stores.length < MAX_STORES ? (
            <Box
              component="form"
              onSubmit={(event) => {
                event.preventDefault();
                handleAdd();
              }}
              sx={{ display: 'flex', gap: 1, mt: stores.length > 0 ? 1 : 0 }}
            >
              <TextField
                fullWidth
                size="small"
                placeholder="New store, e.g. Trader Joe's"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                inputProps={{ maxLength: MAX_STORE_NAME_LENGTH }}
                autoFocus={!isPhone && stores.length === 0}
              />
              <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={!newName.trim()}>
                Add
              </Button>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              You can have up to {MAX_STORES} stores.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Done</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmDelete !== null} onClose={() => setConfirmDelete(null)}>
        <DialogTitle>Delete "{confirmDelete?.name}"?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Its items stay on your grocery list. They just won't be marked for this store anymore.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (confirmDelete) deleteStore(confirmDelete.id);
              setConfirmDelete(null);
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
