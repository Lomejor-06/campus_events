import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { categoryColor, categoryIcon, categoryLabel } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { deleteCategory, deleteDepartment, deleteVenue, saveCategory, saveDepartment, saveVenue } from '../../services/admin';
import { getCategories, getDepartments, getVenues } from '../../services/reference';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { Category, Department, Venue } from '../../types';
import { AdminHeading } from './AdminShell';

type Tab = 'categories' | 'venues' | 'departments';
const TABS: Tab[] = ['categories', 'venues', 'departments'];
const FORM_ID = 'settings-form';

/** Shared plumbing for the three tabs: the edit modal, the delete dialog and the toasts. */
function useEditor<T extends { id: string | number; name: string }>(
  save: (row: Partial<T>) => Promise<void>,
  remove: (id: T['id']) => Promise<void>,
  reload: () => void,
) {
  const { t } = useTranslation();
  const toast = useToast();
  const [editing, setEditing] = useState<Partial<T> | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await save(editing);
      toast.success(t('admin.settings.saved'));
      setEditing(null);
      reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id);
      toast.info(t('admin.settings.deleted'));
      setDeleting(null);
      reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  const set = <K extends keyof T>(key: K, value: T[K]) => setEditing((row) => (row ? { ...row, [key]: value } : row));

  return { editing, setEditing, deleting, setDeleting, busy, submit, confirmDelete, set };
}

function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="d-inline-flex gap-1">
      <button type="button" className="btn btn-sm btn-light btn-icon" onClick={onEdit} aria-label={`${t('common.edit')}: ${name}`} title={t('common.edit')}>
        <i className="bi bi-pencil" aria-hidden="true" />
      </button>
      <button type="button" className="btn btn-sm btn-light btn-icon text-danger" onClick={onDelete} aria-label={`${t('common.delete')}: ${name}`} title={t('common.delete')}>
        <i className="bi bi-trash3" aria-hidden="true" />
      </button>
    </div>
  );
}

function EditModal({ open, title, busy, onClose, children }: { open: boolean; title: string; busy: boolean; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            {t('common.save')}
          </button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

function TableShell({ loading, error, onRetry, empty, children }: { loading: boolean; error: unknown; onRetry: () => void; empty: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading) return <RowsSkeleton />;
  if (empty) return <EmptyState icon="bi-inbox" title={t('admin.overview.noData')} />;
  return <div className="table-responsive">{children}</div>;
}

// ---- Categories -------------------------------------------------------------------------------

function CategoriesTab() {
  const { t } = useTranslation();
  const query = useQuery('settings:categories', getCategories);
  const ed = useEditor<Category>(saveCategory, deleteCategory, query.reload);
  const rows = query.data ?? [];
  const row = ed.editing;

  return (
    <>
      <div className="d-flex justify-content-end p-3 border-bottom">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => ed.setEditing({ name: '', slug: null, color: '#01499d', icon: 'bi-calendar-event' })}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          {t('admin.settings.add')}
        </button>
      </div>
      <TableShell loading={!query.data} error={query.error} onRetry={query.reload} empty={rows.length === 0}>
        <table className="table data-table align-middle">
          <thead>
            <tr>
              <th scope="col">{t('admin.settings.name')}</th>
              <th scope="col">{t('admin.settings.slug')}</th>
              <th scope="col">{t('admin.settings.color')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <span className="icon-tile" style={{ width: '2.25rem', height: '2.25rem', fontSize: '1rem', background: `color-mix(in srgb, ${categoryColor(c)} 12%, white)`, color: categoryColor(c) }}>
                      <i className={`bi ${categoryIcon(c)}`} aria-hidden="true" />
                    </span>
                    <div>
                      <div className="fw-semibold">{categoryLabel(t, c)}</div>
                      {categoryLabel(t, c) !== c.name && <div className="small text-secondary">{c.name}</div>}
                    </div>
                  </div>
                </td>
                <td>
                  <code>{c.slug ?? '—'}</code>
                </td>
                <td>
                  <span className="d-inline-flex align-items-center gap-2 small">
                    <span className="legend-dot" style={{ background: categoryColor(c) }} aria-hidden="true" />
                    {categoryColor(c)}
                  </span>
                </td>
                <td className="text-end">
                  <RowActions name={c.name} onEdit={() => ed.setEditing(c)} onDelete={() => ed.setDeleting(c)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>

      <EditModal open={!!row} title={row?.id ? t('common.edit') : t('admin.settings.add')} busy={ed.busy} onClose={() => ed.setEditing(null)}>
        {row && (
          <form id={FORM_ID} onSubmit={(e) => void ed.submit(e)}>
            <div className="mb-3">
              <label className="form-label" htmlFor="cat-name">
                {t('admin.settings.name')}
              </label>
              <input id="cat-name" className="form-control" value={row.name ?? ''} onChange={(e) => ed.set('name', e.target.value)} required maxLength={80} autoFocus />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="cat-slug">
                {t('admin.settings.slug')} <span className="text-secondary fw-normal">({t('common.optional')})</span>
              </label>
              <input
                id="cat-slug"
                className="form-control"
                value={row.slug ?? ''}
                onChange={(e) => ed.set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') || null)}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={40}
                aria-describedby="cat-slug-hint"
              />
              <div id="cat-slug-hint" className="form-text">
                {t('admin.settings.slugHint')}
              </div>
            </div>
            <div className="row g-3">
              <div className="col-4">
                <label className="form-label" htmlFor="cat-color">
                  {t('admin.settings.color')}
                </label>
                <input id="cat-color" type="color" className="form-control form-control-color w-100" value={row.color ?? '#01499d'} onChange={(e) => ed.set('color', e.target.value)} />
              </div>
              <div className="col-8">
                <label className="form-label" htmlFor="cat-icon">
                  {t('admin.settings.icon')}
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className={`bi ${categoryIcon({ icon: row.icon ?? null })}`} aria-hidden="true" />
                  </span>
                  <input
                    id="cat-icon"
                    className="form-control"
                    value={row.icon ?? ''}
                    onChange={(e) => ed.set('icon', e.target.value.trim() || null)}
                    pattern="bi(-[a-z0-9]+)+"
                    aria-describedby="cat-icon-hint"
                  />
                </div>
                <div id="cat-icon-hint" className="form-text">
                  {t('admin.settings.iconHint')}
                </div>
              </div>
            </div>
          </form>
        )}
      </EditModal>

      <ConfirmDialog
        open={!!ed.deleting}
        title={t('admin.settings.deleteConfirm.title', { name: ed.deleting?.name ?? '' })}
        text={t('admin.settings.deleteConfirm.text')}
        confirmLabel={t('common.delete')}
        danger
        busy={ed.busy}
        onConfirm={() => void ed.confirmDelete()}
        onCancel={() => ed.setDeleting(null)}
      />
    </>
  );
}

// ---- Venues -------------------------------------------------------------------------------------

function VenuesTab() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useQuery('settings:venues', getVenues);
  const ed = useEditor<Venue>(saveVenue, deleteVenue, query.reload);
  const rows = query.data ?? [];
  const row = ed.editing;

  return (
    <>
      <div className="d-flex justify-content-end p-3 border-bottom">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => ed.setEditing({ name: '', location: null, capacity: 100, is_active: true })}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          {t('admin.settings.add')}
        </button>
      </div>
      <TableShell loading={!query.data} error={query.error} onRetry={query.reload} empty={rows.length === 0}>
        <table className="table data-table align-middle">
          <thead>
            <tr>
              <th scope="col">{t('admin.settings.name')}</th>
              <th scope="col">{t('admin.settings.location')}</th>
              <th scope="col" className="text-end">
                {t('admin.settings.capacity')}
              </th>
              <th scope="col">{t('admin.users.table.status')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id}>
                <td className="fw-semibold">{v.name}</td>
                <td className="small text-secondary">{v.location || '—'}</td>
                <td className="text-end">{f.number(v.capacity)}</td>
                <td>{v.is_active ? <span className="status-pill success">{t('admin.users.active')}</span> : <span className="status-pill neutral">{t('admin.users.inactive')}</span>}</td>
                <td className="text-end">
                  <RowActions name={v.name} onEdit={() => ed.setEditing(v)} onDelete={() => ed.setDeleting(v)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>

      <EditModal open={!!row} title={row?.id ? t('common.edit') : t('admin.settings.add')} busy={ed.busy} onClose={() => ed.setEditing(null)}>
        {row && (
          <form id={FORM_ID} onSubmit={(e) => void ed.submit(e)}>
            <div className="mb-3">
              <label className="form-label" htmlFor="venue-name">
                {t('admin.settings.name')}
              </label>
              <input id="venue-name" className="form-control" value={row.name ?? ''} onChange={(e) => ed.set('name', e.target.value)} required maxLength={120} autoFocus />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="venue-location">
                {t('admin.settings.location')} <span className="text-secondary fw-normal">({t('common.optional')})</span>
              </label>
              <input id="venue-location" className="form-control" value={row.location ?? ''} onChange={(e) => ed.set('location', e.target.value || null)} maxLength={160} />
            </div>
            <div className="row g-3 align-items-end">
              <div className="col-5">
                <label className="form-label" htmlFor="venue-capacity">
                  {t('admin.settings.capacity')}
                </label>
                <input
                  id="venue-capacity"
                  type="number"
                  min={0}
                  max={100000}
                  className="form-control"
                  value={row.capacity ?? 0}
                  onChange={(e) => ed.set('capacity', Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  required
                />
              </div>
              <div className="col-7">
                <div className="form-check form-switch mb-2">
                  <input id="venue-active" className="form-check-input" type="checkbox" role="switch" checked={row.is_active ?? true} onChange={(e) => ed.set('is_active', e.target.checked)} />
                  <label className="form-check-label" htmlFor="venue-active">
                    {t('admin.settings.active')}
                  </label>
                </div>
              </div>
            </div>
          </form>
        )}
      </EditModal>

      <ConfirmDialog
        open={!!ed.deleting}
        title={t('admin.settings.deleteConfirm.title', { name: ed.deleting?.name ?? '' })}
        text={t('admin.settings.deleteConfirm.text')}
        confirmLabel={t('common.delete')}
        danger
        busy={ed.busy}
        onConfirm={() => void ed.confirmDelete()}
        onCancel={() => ed.setDeleting(null)}
      />
    </>
  );
}

// ---- Departments ------------------------------------------------------------------------------

function DepartmentsTab() {
  const { t } = useTranslation();
  const query = useQuery('settings:departments', getDepartments);
  const ed = useEditor<Department>(saveDepartment, deleteDepartment, query.reload);
  const rows = query.data ?? [];
  const colleges = [...new Set(rows.map((d) => d.college))].sort();
  const row = ed.editing;

  return (
    <>
      <div className="d-flex justify-content-end p-3 border-bottom">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => ed.setEditing({ name: '', code: '', college: '' })}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          {t('admin.settings.add')}
        </button>
      </div>
      <TableShell loading={!query.data} error={query.error} onRetry={query.reload} empty={rows.length === 0}>
        <table className="table data-table align-middle">
          <thead>
            <tr>
              <th scope="col">{t('admin.settings.code')}</th>
              <th scope="col">{t('admin.settings.name')}</th>
              <th scope="col">{t('admin.settings.college')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td>
                  <span className="status-pill info">{d.code}</span>
                </td>
                <td className="fw-semibold">{d.name}</td>
                <td className="small text-secondary">{d.college}</td>
                <td className="text-end">
                  <RowActions name={d.name} onEdit={() => ed.setEditing(d)} onDelete={() => ed.setDeleting(d)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>

      <EditModal open={!!row} title={row?.id ? t('common.edit') : t('admin.settings.add')} busy={ed.busy} onClose={() => ed.setEditing(null)}>
        {row && (
          <form id={FORM_ID} onSubmit={(e) => void ed.submit(e)}>
            <div className="row g-3 mb-3">
              <div className="col-4">
                <label className="form-label" htmlFor="dept-code">
                  {t('admin.settings.code')}
                </label>
                <input
                  id="dept-code"
                  className="form-control text-uppercase"
                  value={row.code ?? ''}
                  onChange={(e) => ed.set('code', e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  required
                  maxLength={12}
                  autoFocus
                />
              </div>
              <div className="col-8">
                <label className="form-label" htmlFor="dept-name">
                  {t('admin.settings.name')}
                </label>
                <input id="dept-name" className="form-control" value={row.name ?? ''} onChange={(e) => ed.set('name', e.target.value)} required maxLength={120} />
              </div>
            </div>
            <label className="form-label" htmlFor="dept-college">
              {t('admin.settings.college')}
            </label>
            <input id="dept-college" className="form-control" list="dept-colleges" value={row.college ?? ''} onChange={(e) => ed.set('college', e.target.value)} required maxLength={120} />
            <datalist id="dept-colleges">
              {colleges.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </form>
        )}
      </EditModal>

      <ConfirmDialog
        open={!!ed.deleting}
        title={t('admin.settings.deleteConfirm.title', { name: ed.deleting?.name ?? '' })}
        text={t('admin.settings.deleteConfirm.text')}
        confirmLabel={t('common.delete')}
        danger
        busy={ed.busy}
        onConfirm={() => void ed.confirmDelete()}
        onCancel={() => ed.setDeleting(null)}
      />
    </>
  );
}

export default function AdminSettings() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('categories');
  useDocumentTitle(t('admin.nav.settings'));

  return (
    <>
      <AdminHeading title={t('admin.nav.settings')} lead={t('admin.settings.lead')} />
      <div className="segmented mb-3" role="tablist" aria-label={t('admin.nav.settings')}>
        {TABS.map((name) => (
          <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>
            {t(`admin.settings.tabs.${name}`)}
          </button>
        ))}
      </div>
      <div className="surface overflow-hidden" role="tabpanel">
        {tab === 'categories' && <CategoriesTab />}
        {tab === 'venues' && <VenuesTab />}
        {tab === 'departments' && <DepartmentsTab />}
      </div>
    </>
  );
}
