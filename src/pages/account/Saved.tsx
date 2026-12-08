import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { listSavedEvents, unsaveEvent } from '../../services/saved';
import { EventCard } from '../../components/events/EventCard';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

export default function Saved() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const userId = user!.id;
  const query = useQuery(`saved:${userId}`, () => listSavedEvents(userId));
  const [removing, setRemoving] = useState<string | null>(null);
  useDocumentTitle(t('saved.title'));

  const remove = async (eventId: string) => {
    setRemoving(eventId);
    try {
      await unsaveEvent(eventId, userId);
      query.mutate((list) => list?.filter((s) => s.event_id !== eventId));
      toast.info(t('event.unsavedToast'));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <>
      <PageBand title={t('saved.title')} lead={t('saved.lead')} crumbs={[{ label: t('saved.title') }]} />
      <PageBody>
        {query.error ? (
          <div className="surface">
            <ErrorState error={query.error} onRetry={query.reload} />
          </div>
        ) : !query.data ? (
          <CardGridSkeleton count={3} />
        ) : query.data.length === 0 ? (
          <div className="surface">
            <EmptyState
              icon="bi-bookmark-heart"
              title={t('saved.empty.title')}
              text={t('saved.empty.text')}
              action={
                <Link to="/events" className="btn btn-primary">
                  {t('common.browseEvents')}
                </Link>
              }
            />
          </div>
        ) : (
          <div className="row g-4">
            {query.data.map((item) => (
              <div className="col-md-6 col-xl-4" key={item.id}>
                <EventCard
                  event={item.event!}
                  footer={
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-danger text-decoration-none p-0"
                      onClick={() => void remove(item.event_id)}
                      disabled={removing === item.event_id}
                    >
                      <i className="bi bi-bookmark-x me-1" aria-hidden="true" />
                      {t('saved.remove')}
                    </button>
                  }
                />
              </div>
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
