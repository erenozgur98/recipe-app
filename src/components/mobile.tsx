// Shared bits for the phone layout: the screen size check, the bottom tab bar height, and the popup animation.
import { forwardRef, ReactElement, Ref } from 'react';
import Fade from '@mui/material/Fade';
import Slide from '@mui/material/Slide';
import useMediaQuery from '@mui/material/useMediaQuery';
import { TransitionProps } from '@mui/material/transitions';

/** Phones: narrower than MUI's sm breakpoint (600px). Same as theme.breakpoints.down('sm'). */
export const PHONE_QUERY = '(max-width:599.95px)';

/** Height of the bottom tab bar, shown on phones and small tablets. */
export const BOTTOM_NAV_HEIGHT = 64;

/** Bottom offset for things pinned near the bottom, clear of the tab bar and the iPhone home bar. */
export const ABOVE_BOTTOM_NAV = `calc(${BOTTOM_NAV_HEIGHT}px + 16px + env(safe-area-inset-bottom))`;

/** True on phones. Reads the screen size on the first render, so the layout doesn't flip after it shows. */
export const useIsPhone = (): boolean => useMediaQuery(PHONE_QUERY, { noSsr: true });

/** Popups slide up from the bottom on phones and fade in on bigger screens. */
export const DialogTransition = forwardRef(function DialogTransition(
  props: TransitionProps & { children: ReactElement<any, any> },
  ref: Ref<unknown>
) {
  const isPhone = useIsPhone();
  return isPhone ? <Slide direction="up" ref={ref} {...props} /> : <Fade ref={ref} {...props} />;
});
