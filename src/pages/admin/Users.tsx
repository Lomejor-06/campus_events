import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { initials } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { approveLecturer, deleteUser, listUsers, updateUser } from '../../services/admin';
import { Dropdown } from '../../components/ui/Dropdown';
import { ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { Profile, Role } from '../../types';
import { AdminHeading } from './AdminShell';

const ROLES: Role[] = ['student', 'pending_lecturer', 'staff', 'admin'];
const ROLE_PILL: Record<Role, string> = { student: 'info', pending_lecturer: 'warning', staff: 'gold', admin: 'dark' };

export default function AdminUsers() {
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const role = (ROLES as string[]).includes(params.get('role') ?? '') ? (params.get('role') as Role) : 'all';
  const search = params.get('q') ?? '';
  const [draft, setDraft] = useState(search);
  const query = useQuery(`admin-users:${role}:${search}`, () => listUsers({ role, search }), { keepPrevious: true });
  const [confirm, setConfirm] = useState<{ kind: 'reject' | 'delete'; person: Profile } | null>(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(t('admin.nav.users'));

  const setFilter = (name: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFilter('q', draft.trim() || null);
  };

  const run = async (action: () => Promise<void>, message: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      setConfirm(null);
      query.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  const users = query.data ?? [];

  return (
    <>
      <AdminHeading title={t('admin.nav.users')} lead={t('admin.users.lead')} />

      <div className="surface overflow-hidden">
        <div className="p-3 border-bottom">
          <form className="row g-2" role="search" onSubmit={submit}>
            <div className="col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  type="search"
                  className="form-control border-start-0 ps-0"
                  placeholder={t('admin.users.search')}
                  aria-label={t('admin.users.search')}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (!e.target.value && search) setFilter('q', null);
                  }}
                />
              </div>
            </div>
            <div className="col-8 col-md-3">
              <select className="form-select" value={role} aria-label={t('admin.users.table.role')} onChange={(e) => setFilter('role', e.target.value === 'all' ? null : e.target.value)}>
                <option value="all">{t('admin.users.allRoles')}</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`roles.${r}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2 d-grid">
              <button type="submit" className="btn btn-primary">
                {t('common.search')}
              </button>
            </div>
          </form>
        </div>

        {query.error ? (
          <ErrorState error={query.error} onRetry={query.reload} />
        ) : !query.data ? (
          <RowsSkeleton />
        ) : users.length === 0 ? (
          <EmptyState icon="bi-person-x" title={t('admin.users.empty')} />
        ) : (
          <div className="table-responsive" style={{ opacity: query.loading ? 0.6 : 1 }}>
            <table className="table data-table align-middle">
              <thead>
                <tr>
                  <th scope="col">{t('admin.users.table.user')}</th>
                  <th scope="col">{t('admin.users.table.role')}</th>
                  <th scope="col">{t('admin.users.table.department')}</th>
                  <th scope="col">{t('admin.users.table.joined')}</th>
                  <th scope="col">{t('admin.users.table.status')}</th>
                  <th scope="col">
                    <span className="visually-hidden">{t('common.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((person) => {
                  const isSelf = person.id === user?.id;
                  const locked = isSelf || !!person.is_superadmin;
                  const name = person.full_name ?? person.email;
                  return (
                    <tr key={person.id}>
                      <td style={{ minWidth: '16rem' }}>
                        <div className="d-flex align-items-center gap-2">
                          <span className={`avatar md${person.role === 'student' ? ' blue' : ''}`} aria-hidden="true">
                            {initials(person.full_name)}
                          </span>
                          <div className="min-w-0">
                            <div className="fw-semibold text-truncate">
                              {name}
                              {isSelf && <span className="status-pill neutral ms-2 py-0">{t('common.you')}</span>}
                            </div>
                            <div className="small text-secondary text-truncate">{person.email}</div>
                            {(person.matric_number || person.staff_id) && (
                              <div className="small text-secondary">{person.matric_number ?? person.staff_id}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${ROLE_PILL[person.role]}`}>{t(`roles.${person.role}`)}</span>
                      </td>
                      <td className="small" title={person.department?.name}>
                        {person.department?.code ?? '—'}
                      </td>
                      <td className="small text-nowrap">{f.date(person.created_at, 'medium')}</td>
                      <td>
                        {person.is_active === false ? (
                          <span className="status-pill danger">{t('admin.users.inactive')}</span>
                        ) : (
                          <span className="status-pill success">{t('admin.users.active')}</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        {person.role === 'pending_lecturer' ? (
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={busy}
                              onClick={() => void run(() => approveLecturer(person.id), t('admin.users.approved', { name }))}
                            >
                              {t('admin.users.approve')}
                            </button>
                            <button type="button" className="btn btn-sm btn-light" disabled={busy} onClick={() => setConfirm({ kind: 'reject', person })}>
                              {t('admin.users.reject')}
                            </button>
                          </div>
                        ) : locked ? (
                          <span className="small text-secondary" title={t('admin.users.protected')}>
                            <i className="bi bi-shield-lock" aria-hidden="true" />
                            <span className="visually-hidden">{t('admin.users.protected')}</span>
                          </span>
                        ) : (
                          <Dropdown
                            floating
                            buttonClassName="btn btn-sm btn-light btn-icon"
                            ariaLabel={`${t('common.actions')}: ${name}`}
                            label={<i className="bi bi-three-dots" aria-hidden="true" />}
                          >
                            {person.role !== 'admin' && (
                              <button type="button" className="dropdown-item" onClick={() => void run(() => updateUser(person.id, { role: 'admin' }), t('admin.users.updated'))}>
                                <i className="bi bi-shield-check me-2" aria-hidden="true" />
                                {t('admin.users.makeAdmin')}
                              </button>
                            )}
                            {person.role !== 'staff' && (
                              <button type="button" className="dropdown-item" onClick={() => void run(() => updateUser(person.id, { role: 'staff' }), t('admin.users.updated'))}>
                                <i className="bi bi-person-workspace me-2" aria-hidden="true" />
                                {t('admin.users.makeStaff')}
                              </button>
                            )}
                            {person.role !== 'student' && (
                              <button type="button" className="dropdown-item" onClick={() => void run(() => updateUser(person.id, { role: 'student' }), t('admin.users.updated'))}>
                                <i className="bi bi-mortarboard me-2" aria-hidden="true" />
                                {t('admin.users.makeStudent')}
                              </button>
                            )}
                            <div className="dropdown-divider" />
                            {person.is_active === false ? (
                              <button type="button" className="dropdown-item" onClick={() => void run(() => updateUser(person.id, { is_active: true }), t('admin.users.updated'))}>
                                <i className="bi bi-person-check me-2" aria-hidden="true" />
                                {t('admin.users.activate')}
                              </button>
                            ) : (
                              <button type="button" className="dropdown-item text-warning" onClick={() => void run(() => updateUser(person.id, { is_active: false }), t('admin.users.updated'))}>
                                <i className="bi bi-person-slash me-2" aria-hidden="true" />
                                {t('admin.users.deactivate')}
                              </button>
                            )}
                            <button type="button" className="dropdown-item text-danger" onClick={() => setConfirm({ kind: 'delete', person })}>
                              <i className="bi bi-trash3 me-2" aria-hidden="true" />
                              {t('admin.users.delete')}
                            </button>
                          </Dropdown>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'reject' ? t('admin.users.rejectConfirm.title') : t('admin.users.deleteConfirm.title')}
        text={
          confirm?.kind === 'reject'
            ? t('admin.users.rejectConfirm.text', { name: confirm.person.full_name ?? confirm.person.email })
            : t('admin.users.deleteConfirm.text', { name: confirm?.person.full_name ?? confirm?.person.email ?? '' })
        }
        confirmLabel={confirm?.kind === 'reject' ? t('admin.users.reject') : t('admin.users.delete')}
        danger
        busy={busy}
        onConfirm={() => confirm && void run(() => deleteUser(confirm.person.id), t('admin.users.deleted'))}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
