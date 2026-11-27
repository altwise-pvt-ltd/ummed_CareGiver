import { BellIcon, ChildIcon, NewspaperIcon } from '@/shared/components/icons';

// Top nav (web, tablet) and bottom tab bar (mobile). `to` is a path from the app root (without the leading /)
// and matches a route in ../App.jsx.
export const NAV = [
  { to: 'feed', label: 'Feed', icon: NewspaperIcon },
  { to: 'notifications', label: 'Notifications', icon: BellIcon },
  { to: 'my-child', label: 'My Child', icon: ChildIcon },
];
