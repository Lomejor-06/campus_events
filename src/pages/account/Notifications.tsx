import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useNotifications } from '../../contexts/notifications';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { notificationIcon, notificationText } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import {
  deleteNotification,
  deleteReadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notifications';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';

export default function Notifications() {
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const { user } = useAuth();
  const { version, setUnread } = useNotifications();
  const userId = user!.id;
  const query = useQuery(`notifications:${userId}:${version}`, () => listNotifications(userId), { keepPrevious: true });
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState(false);
  useDocumentTitle(t('notifications.title'));

  const items = query.data ?? [];
  const unreadCount = items.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? items.filter((n) => !n.read) : items;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  const markRead = (id: string) =>
    run(async () => {
      await markNotificationRead(id);
      query.mutate((list) => list?.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnread((c) => c - 1);
    });

  const markAll = () =>
    run(async () => {
      await markAllNotificationsRead(userId);
      query.mutate((list) => list?.map((n) => ({ ...n, read: true })));
      setUnread(() => 0);
    });

  const remove = (id: string, wasUnread: boolean) =>
    run(async () => {
      await deleteNotification(id);
      query.mutate((list) => list?.filter((n) => n.id !== id));
      if (wasUnread) setUnread((c) => c - 1);
    });

  const clearRead = () =>
    run(async () => {
      await deleteReadNotifications(userId);
      query.mutate((list) => list?.filter((n) => !n.read));
    });

  return (
    <>
      <PageBand
        title={t('notifications.title')}
        lead={t('notifications.lead')}
        crumbs={[{ label: t('notifications.title') }]}
        actions={
          <>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-gold" onClick={() => void markAll()} disabled={busy}>
                <i className="bi bi-check2-all me-2" aria-hidden="true" />
                {t('notifications.markAllRead')}
              </button>
            )}
            {items.some((n) => n.read) && (
              <button type="button" className="btn btn-ghost-light" onClick={() => void clearRead()} disabled={busy}>
                <i className="bi bi-trash3 me-2" aria-hidden="true" />
                {t('notifications.clearRead')}
              </button>
            )}
          </>
        }
      />
      <PageBody>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
          <div className="segmented" role="tablist">
            <button type="button" role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              {t('notifications.filterAll')}
              <span className="count">{items.length}</span>
            </button>
            <button type="button" role="tab" aria-selected={filter === 'unread'} className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>
              {t('notifications.filterUnread')}
              <span className="count">{unreadCount}</span>
            </button>
          </div>
          {unreadCount > 0 && <span className="status-pill gold">{t('notifications.unread', { count: unreadCount })}</span>}
        </div>

        <div className="surface overflow-hidden">
          {query.error ? (
            <ErrorState error={query.error} onRetry={query.reload} />
          ) : !query.data ? (
            <RowsSkeleton />
          ) : visible.length === 0 ? (
            <EmptyState icon="bi-bell-slash" title={t('notifications.empty.title')} text={t('notifications.empty.text')} />
          ) : (
            visible.map((n) => {
              const text = notificationText(t, n);
              const look = notificationIcon(n.type);
              return (
                <div key={n.id} className={`notif-item${n.read ? '' : ' unread'}`}>
                  <span className={`icon-tile ${look.tone}`}>
                    <i className={`bi ${look.icon}`} aria-hidden="true" />
                  </span>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex flex-wrap align-items-baseline gap-2">
                      <span className={`${n.read ? 'fw-semibold' : 'fw-bold'} text-body`}>{text.title}</span>
                      {!n.read && <span className="status-pill info py-0">{t('common.new')}</span>}
                    </div>
                    <div className="text-secondary small mt-1" style={{ whiteSpace: 'pre-line' }}>
                      {text.message}
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-2 small">
                      <span className="text-secondary" title={f.dateTime(n.created_at, 'medium')}>
                        <i className="bi bi-clock me-1" aria-hidden="true" />
                        {f.relative(n.created_at)}
                      </span>
                      {n.event_id && (
                        <Link to={`/events/${n.event_id}`} className="fw-semibold" onClick={() => !n.read && void markRead(n.id)}>
                          {t('notifications.viewEvent')} <i className="bi bi-arrow-right" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="d-flex flex-column flex-sm-row gap-1 flex-shrink-0">
                    {!n.read && (
                      <button
                        type="button"
                        className="btn btn-sm btn-soft btn-icon"
                        title={t('notifications.markRead')}
                        aria-label={t('notifications.markRead')}
                        onClick={() => void markRead(n.id)}
                        disabled={busy}
                      >
                        <i className="bi bi-check2" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-light btn-icon"
                      title={t('notifications.delete')}
                      aria-label={t('notifications.delete')}
                      onClick={() => void remove(n.id, !n.read)}
                      disabled={busy}
                    >
                      <i className="bi bi-trash3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PageBody>
    </>
  );
}
