// Puts a store's items in the order they're picked up there, with up and down arrows. Saved with "Save".
import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import VerticalAlignTopIcon from '@mui/icons-material/VerticalAlignTop';
import { Store } from '../data/stores';
import { useAppData } from '../hooks/useAppData';
import { ListedItem, getStoreItemsInOrder, getUsualOrder } from '../hooks/useGroceryList';
import { useIsPhone } from './mobile';

interface StoreOrderDialogProps {
  open: boolean;
  onClose: () => void;
  store?: Store;
}

export const StoreOrderDialog = ({ open, onClose, store }: StoreOrderDialogProps) => {
  const isPhone = useIsPhone();
  return (
    <Dialog open={open && !!store} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isPhone} scroll="paper">
      {/* Mounted only while open, so it starts from the saved order each time. */}
      {open && store && <OrderEditor store={store} onClose={onClose} />}
    </Dialog>
  );
};

const OrderEditor = ({ store, onClose }: { store: Store; onClose: () => void }) => {
  const { customGroceryItems, setStoreOrder } = useAppData();
  const [items, setItems] = useState<ListedItem[]>(() => getStoreItemsInOrder(store, customGroceryItems));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setItems(next);
  };

  // Back to the usual order: by heading, like the full list.
  const resetOrder = () => {
    const inStore = new Set(store.items);
    setItems(getUsualOrder(customGroceryItems).filter((item) => inStore.has(item.name)));
  };

  const save = () => {
    setStoreOrder(
      store.id,
      items.map((item) => item.name)
    );
    onClose();
  };

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        Order at {store.name}
        <Typography variant="body2" component="span" color="text.secondary" sx={{ display: 'block' }}>
          Put items in the order you walk past them. New items you mark for {store.name} go at the end.
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {items.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No items are marked for {store.name} yet. Tap the store button next to an item to add it.
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding>
            {items.map((item, index) => (
              <Box key={item.name}>
                {index > 0 && <Divider />}
                <ListItem
                  sx={{ py: { xs: 0.75, sm: 0.25 }, pr: 1 }}
                  secondaryAction={
                    <Box sx={{ display: 'flex' }}>
                      <IconButton
                        aria-label={`move ${item.name} to the top`}
                        onClick={() => move(index, 0)}
                        disabled={index === 0}
                        size="small"
                      >
                        <VerticalAlignTopIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        aria-label={`move ${item.name} up`}
                        onClick={() => move(index, index - 1)}
                        disabled={index === 0}
                      >
                        <ArrowUpwardIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        aria-label={`move ${item.name} down`}
                        onClick={() => move(index, index + 1)}
                        disabled={index === items.length - 1}
                        edge="end"
                      >
                        <ArrowDownwardIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ minWidth: 28, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {index + 1}.
                  </Typography>
                  <ListItemText
                    primary={item.name}
                    secondary={item.category}
                    sx={{ pr: 15 }}
                    primaryTypographyProps={{ sx: { fontSize: { xs: '1rem', sm: undefined } } }}
                  />
                </ListItem>
              </Box>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        <Button onClick={resetOrder} disabled={items.length === 0}>
          Usual order
        </Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={items.length === 0}>
            Save
          </Button>
        </Box>
      </DialogActions>
    </>
  );
};
