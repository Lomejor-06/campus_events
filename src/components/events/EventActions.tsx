import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../contexts/toast';
import { eventState } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { deleteEvent, setEventStatus } from '../../services/events';
import { ConfirmDialog } from '../ui/Modal';
import { Dropdown } from '../ui/Dropdown';
import type { CampusEvent } from '../../types';

/** The "…" menu for an event in organiser and admin tables. */
export function EventActions({ event, onChanged }: { event: CampusEvent; onChanged: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const state = eventState(event);

  const run = async (action: () => Promise<void>, message: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      setConfirm(null);
      onChanged();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dropdown
        floating
        buttonClassName="btn btn-sm btn-light btn-icon"
        ariaLabel={`${t('common.actions')}: ${event.title}`}
        label={<i className="bi bi-three-dots" aria-hidden="true" />}
      >
        <Link className="dropdown-item" to={`/events/${event.id}`}>
          <i className="bi bi-eye me-2" aria-hidden="true" />
          {t('organiser.actions.view')}
        </Link>
        <Link className="dropdown-item" to={`/events/${event.id}/edit`}>
          <i className="bi bi-pencil me-2" aria-hidden="true" />
          {t('organiser.actions.edit')}
        </Link>
        <Link className="dropdown-item" to={`/events/${event.id}/attendees`}>
          <i className="bi bi-person-check me-2" aria-hidden="true" />
          {t('organiser.actions.attendees')}
        </Link>
        {event.status === 'draft' && (
          <button
            type="button"
            className="dropdown-item"
            onClick={() => void run(() => setEventStatus(event.id, 'published'), t('organiser.published'))}
            disabled={busy}
          >
            <i className="bi bi-send me-2" aria-hidden="true" />
            {t('organiser.actions.publish')}
          </button>
        )}
        {event.status === 'published' && state !== 'ended' && (
          <button type="button" className="dropdown-item text-warning" onClick={() => setConfirm('cancel')}>
            <i className="bi bi-x-circle me-2" aria-hidden="true" />
            {t('organiser.actions.cancelEvent')}
          </button>
        )}
        <div className="dropdown-divider" />
        <button type="button" className="dropdown-item text-danger" onClick={() => setConfirm('delete')}>
          <i className="bi bi-trash3 me-2" aria-hidden="true" />
          {t('organiser.actions.delete')}
        </button>
      </Dropdown>

      <ConfirmDialog
        open={confirm === 'cancel'}
        title={t('organiser.confirmCancel.title')}
        text={
          <>
            <strong className="d-block text-body mb-2">{event.title}</strong>
            {t('organiser.confirmCancel.text')}
          </>
        }
        confirmLabel={t('organiser.confirmCancel.confirm')}
        danger
        busy={busy}
        onConfirm={() => void run(() => setEventStatus(event.id, 'cancelled'), t('organiser.cancelled'))}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title={t('organiser.confirmDelete.title')}
        text={
          <>
            <strong className="d-block text-body mb-2">{event.title}</strong>
            {t('organiser.confirmDelete.text')}
          </>
        }
        confirmLabel={t('organiser.confirmDelete.confirm')}
        danger
        busy={busy}
        onConfirm={() => void run(() => deleteEvent(event.id), t('organiser.deleted'))}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
