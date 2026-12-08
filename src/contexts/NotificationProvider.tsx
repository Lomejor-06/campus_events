import { useCallback, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { notificationIcon, notificationText } from '../lib/display';
import { countUnread, subscribeToNotifications } from '../services/notifications';
import { useAuth } from './auth';
import { useToast } from './toast';
import { NotificationContext, type NotificationState } from './notifications';
import type { AppNotification } from '../types';

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useTranslation();
  const userId = user?.id ?? null;
  const [counts, setCounts] = useState<{ userId: string | null; unread: number }>({ userId: null, unread: 0 });
  const [version, setVersion] = useState(0);

  const onNew = useEffectEvent((n: AppNotification) => {
    setCounts((c) => ({ ...c, unread: c.unread + 1 }));
    setVersion((v) => v + 1);
    const text = notificationText(t, n);
    toast.show({
      title: text.title,
      message: text.message,
      icon: notificationIcon(n.type).icon,
      to: n.event_id ? `/events/${n.event_id}` : '/notifications',
      duration: 8000,
    });
  });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    countUnread(userId).then(
      (unread) => active && setCounts({ userId, unread }),
      () => undefined,
    );
    const channel = subscribeToNotifications(userId, (n) => {
      if (active) onNew(n);
    });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const unread = await countUnread(userId);
      setCounts({ userId, unread });
    } catch {
      // The badge simply keeps its last value.
    }
  }, [userId]);

  const setUnread = useCallback((update: (current: number) => number) => {
    setCounts((c) => ({ ...c, unread: Math.max(0, update(c.unread)) }));
  }, []);

  const value = useMemo<NotificationState>(
    () => ({ unread: userId && counts.userId === userId ? counts.unread : 0, version, refresh, setUnread }),
    [userId, counts, version, refresh, setUnread],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
