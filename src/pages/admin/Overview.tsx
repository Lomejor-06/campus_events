import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { categoryColor, categoryLabel, initials } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { approveLecturer, deleteUser, getAdminStats, listPendingLecturers } from '../../services/admin';
import { ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { Profile } from '../../types';
import { AdminHeading } from './AdminShell';

/** The last six months as 'YYYY-MM', oldest first. */
function lastSixMonths(): string[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

export default function AdminOverview() {
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const stats = useQuery('admin-stats', getAdminStats);
  const pending = useQuery('admin-pending', listPendingLecturers);
  const [rejecting, setRejecting] = useState<Profile | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useDocumentTitle(t('admin.title'));
  const monthsShort = t('dates.monthsShort', { returnObjects: true });

  const approve = async (person: Profile) => {
    setBusy(person.id);
    try {
      await approveLecturer(person.id);
      toast.success(t('admin.users.approved', { name: person.full_name ?? person.email }));
      pending.reload();
      stats.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    setBusy(rejecting.id);
    try {
      await deleteUser(rejecting.id);
      toast.info(t('admin.users.deleted'));
      setRejecting(null);
      pending.reload();
      stats.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  if (stats.error) {
    return (
      <div className="surface">
        <ErrorState error={stats.error} onRetry={stats.reload} />
      </div>
    );
  }

  const s = stats.data;
  const cards = [
    {
      label: t('admin.overview.stats.users'),
      value: s?.users.total,
      icon: 'bi-people',
      tone: '',
      note: s ? `${f.number(s.users.students)} ${t('admin.overview.stats.students').toLowerCase()} · ${f.number(s.users.staff)} ${t('admin.overview.stats.staff').toLowerCase()}` : '',
    },
    { label: t('admin.overview.stats.pending'), value: s?.users.pending, icon: 'bi-hourglass-split', tone: 'amber', note: '' },
    {
      label: t('admin.overview.stats.events'),
      value: s?.events.total,
      icon: 'bi-calendar-event',
      tone: 'gold',
      note: s ? `${f.number(s.events.upcoming)} ${t('admin.overview.stats.upcoming').toLowerCase()}` : '',
    },
    {
      label: t('admin.overview.stats.registrations'),
      value: s?.registrations.total,
      icon: 'bi-ticket-perforated',
      tone: 'green',
      note: s ? `${f.number(s.registrations.checked_in)} ${t('admin.overview.stats.checkedIn').toLowerCase()} · ${t('admin.overview.stats.lastWeek', { count: s.registrations.last_7_days })}` : '',
    },
  ];

  const byMonth = new Map((s?.by_month ?? []).map((m) => [m.month, m.registrations]));
  const months = lastSixMonths().map((key) => ({ key, value: byMonth.get(key) ?? 0, label: monthsShort[Number(key.slice(5)) - 1] }));
  const maxMonth = Math.max(1, ...months.map((m) => m.value));
  const categories = [...(s?.by_category ?? [])].filter((c) => c.events > 0).sort((a, b) => b.events - a.events);
  const maxCategory = Math.max(1, ...categories.map((c) => c.events));

  return (
    <>
      <AdminHeading title={t('admin.nav.overview')} lead={t('admin.overview.lead')} />

      <div className="row g-3 mb-4">
        {cards.map((card) => (
          <div className="col-sm-6 col-xl-3" key={card.label}>
            <div className="surface stat-card">
              <span className={`icon-tile ${card.tone}`}>
                <i className={`bi ${card.icon}`} aria-hidden="true" />
              </span>
              <div className="stat-value">{card.value === undefined ? '—' : f.number(card.value)}</div>
              <div className="stat-label">{card.label}</div>
              {card.note && <div className="small text-secondary mt-1">{card.note}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="surface p-4 h-100">
            <h3 className="h6 fw-bold mb-0">{t('admin.overview.byMonth')}</h3>
            <div className="bar-chart" role="img" aria-label={months.map((m) => `${m.label}: ${m.value}`).join(', ')}>
              {months.map((m) => (
                <div className="bar-col" key={m.key}>
                  <span className="bar-value">{m.value}</span>
                  <div className="bar" style={{ height: `${(m.value / maxMonth) * 100}%` }} />
                  <span className="bar-label">{m.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="surface p-4 h-100">
            <h3 className="h6 fw-bold mb-3">{t('admin.overview.byCategory')}</h3>
            {categories.length === 0 ? (
              <p className="text-secondary small mb-0">{t('admin.overview.noData')}</p>
            ) : (
              <div className="d-grid gap-3">
                {categories.slice(0, 7).map((c) => (
                  <div className="hbar" key={c.id}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold text-truncate me-2">{categoryLabel(t, c)}</span>
                      <span className="text-secondary">{c.events}</span>
                    </div>
                    <div className="hbar-track">
                      <div className="hbar-fill" style={{ width: `${(c.events / maxCategory) * 100}%`, background: categoryColor(c) }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="surface overflow-hidden h-100">
            <div className="p-4 pb-2">
              <h3 className="h6 fw-bold mb-0">{t('admin.overview.topEvents')}</h3>
            </div>
            {!s ? (
              <RowsSkeleton rows={4} />
            ) : s.top_events.length === 0 ? (
              <p className="text-secondary small px-4 pb-4 mb-0">{t('admin.overview.noData')}</p>
            ) : (
              <div className="table-responsive">
                <table className="table data-table align-middle">
                  <tbody>
                    {s.top_events.map((e, i) => (
                      <tr key={e.id}>
                        <td className="text-secondary fw-bold" style={{ width: '2.5rem' }}>
                          {i + 1}
                        </td>
                        <td>
                          <Link to={`/events/${e.id}`} className="fw-semibold text-body">
                            {e.title}
                          </Link>
                          <div className="small text-secondary">{f.date(e.start_date, 'medium')}</div>
                        </td>
                        <td className="text-end text-nowrap">
                          <span className="fw-bold">{f.number(e.registration_count)}</span>
                          {e.max_attendees ? <span className="text-secondary"> / {f.number(e.max_attendees)}</span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="surface overflow-hidden h-100">
            <div className="p-4 pb-2 d-flex justify-content-between align-items-center">
              <h3 className="h6 fw-bold mb-0">{t('admin.overview.pendingTitle')}</h3>
              <Link to="/admin/users?role=pending_lecturer" className="small">
                {t('admin.overview.reviewAll')}
              </Link>
            </div>
            {pending.error ? (
              <ErrorState error={pending.error} onRetry={pending.reload} />
            ) : !pending.data ? (
              <RowsSkeleton rows={2} />
            ) : pending.data.length === 0 ? (
              <EmptyState icon="bi-patch-check" title={t('admin.overview.noPending')} className="py-4" />
            ) : (
              <div className="px-2 pb-2">
                {pending.data.map((person) => (
                  <div className="d-flex align-items-center gap-3 p-2 rounded-3" key={person.id}>
                    <span className="avatar md" aria-hidden="true">
                      {initials(person.full_name)}
                    </span>
                    <div className="min-w-0 flex-grow-1">
                      <div className="fw-semibold text-truncate">{person.full_name}</div>
                      <div className="small text-secondary text-truncate">
                        {person.staff_id ?? person.email}
                        {person.department ? ` · ${person.department.code}` : ''}
                      </div>
                    </div>
                    <button type="button" className="btn btn-sm btn-success" onClick={() => void approve(person)} disabled={busy === person.id}>
                      {t('admin.users.approve')}
                    </button>
                    <button type="button" className="btn btn-sm btn-light" onClick={() => setRejecting(person)} disabled={busy === person.id}>
                      {t('admin.users.reject')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!rejecting}
        title={t('admin.users.rejectConfirm.title')}
        text={t('admin.users.rejectConfirm.text', { name: rejecting?.full_name ?? rejecting?.email ?? '' })}
        confirmLabel={t('admin.users.reject')}
        danger
        busy={!!busy}
        onConfirm={() => void reject()}
        onCancel={() => setRejecting(null)}
      />
    </>
  );
}
