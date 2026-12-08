import { createContext, useContext } from 'react';

export interface NotificationState {
  /** Unread notifications for the signed-in user. */
  unread: number;
  /** Goes up by one every time a new notification arrives live. */
  version: number;
  refresh: () => Promise<void>;
  setUnread: (update: (current: number) => number) => void;
}

export const NotificationContext = createContext<NotificationState | null>(null);

export function useNotifications(): NotificationState {
  const value = useContext(NotificationContext);
  if (!value) throw new Error('useNotifications must be used inside <NotificationProvider>');
  return value;
}
