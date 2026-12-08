import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { categoryLabel } from '../../lib/display';
import { fromInputValue, toInputValue } from '../../lib/datetime';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import {
  createEvent,
  getEvent,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  updateEvent,
  uploadEventImage,
  venueConflicts,
  type EventInput,
} from '../../services/events';
import { getCategories, getDepartments, getVenues, groupByCollege } from '../../services/reference';
import { AccessDenied } from '../../components/auth/RequireAuth';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import type { Audience, CampusEvent, EventStatus } from '../../types';

/** /events/new and /events/:id/edit */
export default function EventFormPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user, isAdmin } = useAuth();
  const existing = useQuery(id ? `edit-event:${id}` : null, () => getEvent(id!));
  useDocumentTitle(id ? t('form.editTitle') : t('form.createTitle'));

  if (!id) return <EventEditor event={null} />;
  if (existing.error) {
    return (
      <div className="container py-5">
        <div className="surface">
          <ErrorState error={existing.error} onRetry={existing.reload} />
        </div>
      </div>
    );
  }
  if (existing.loading) return <PageLoader />;
  if (!existing.data) {
    return (
      <div className="container py-5">
        <div className="surface">
          <EmptyState icon="bi-calendar2-x" title={t('event.notFound.title')} text={t('event.notFound.text')} />
        </div>
      </div>
    );
  }
  if (existing.data.created_by !== user?.id && !isAdmin) return <AccessDenied />;
  return <EventEditor event={existing.data} />;
}

type FieldName = 'title' | 'start' | 'end' | 'deadline' | 'venue' | 'department' | 'capacity';

interface FormState {
  title: string;
  description: string;
  category_id: string;
  department_id: string;
  start: string;
  end: string;
  deadline: string;
  venueMode: 'campus' | 'custom';
  venue_id: string;
  venue: string;
  max_attendees: string;
  audience: Audience;
  registration_open: boolean;
  image_url: string | null;
}

function initialState(event: CampusEvent | null, departmentId: number | null): FormState {
  if (!event) {
    return {
      title: '',
      description: '',
      category_id: '',
      department_id: departmentId ? String(departmentId) : '',
      start: '',
      end: '',
      deadline: '',
      venueMode: 'campus',
      venue_id: '',
      venue: '',
      max_attendees: '0',
      audience: 'everyone',
      registration_open: true,
      image_url: null,
    };
  }
  return {
    title: event.title,
    description: event.description ?? '',
    category_id: event.category_id ?? '',
    department_id: event.department_id ? String(event.department_id) : '',
    start: toInputValue(event.start_date),
    end: toInputValue(event.end_date),
    deadline: toInputValue(event.registration_deadline),
    venueMode: event.venue_id || !event.venue ? 'campus' : 'custom',
    venue_id: event.venue_id ?? '',
    venue: event.venue ?? '',
    max_attendees: String(event.max_attendees ?? 0),
    audience: event.audience,
    registration_open: event.registration_open,
    image_url: event.image_url,
  };
}

function EventEditor({ event }: { event: CampusEvent | null }) {
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const userId = user!.id;
  const reference = useQuery('event-form-reference', () => Promise.all([getCategories(), getDepartments(), getVenues()]));
  const [categories, departments, venues] = reference.data ?? [[], [], []];

  const [form, setForm] = useState<FormState>(() => initialState(event, profile?.department_id ?? null));
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [saving, setSaving] = useState<EventStatus | 'save' | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    const field: FieldName | null =
      key === 'title' ? 'title'
        : key === 'start' ? 'start'
          : key === 'end' ? 'end'
            : key === 'deadline' ? 'deadline'
              : key === 'venue_id' || key === 'venue' || key === 'venueMode' ? 'venue'
                : key === 'department_id' || key === 'audience' ? 'department'
                  : key === 'max_attendees' ? 'capacity'
                    : null;
    if (field) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  // Live venue clash check while the organiser fills in the form.
  const startIso = fromInputValue(form.start);
  const endIso = fromInputValue(form.end);
  const checkVenue = form.venueMode === 'campus' && !!form.venue_id && !!startIso && !!endIso && endIso > startIso;
  const conflicts = useQuery(checkVenue ? `conflicts:${form.venue_id}:${startIso}:${endIso}:${event?.id ?? ''}` : null, () =>
    venueConflicts(form.venue_id, startIso!, endIso!, event?.id),
  );
  const clash = checkVenue ? conflicts.data?.[0] : undefined;
  const selectedVenue = venues.find((v) => v.id === form.venue_id);

  const validate = (): EventInput | null => {
    const e: Partial<Record<FieldName, string>> = {};
    const deadlineIso = form.deadline ? fromInputValue(form.deadline) : null;
    const capacity = Number(form.max_attendees);
    if (!form.title.trim()) e.title = t('form.errors.title');
    if (!startIso) e.start = t('form.errors.start');
    if (!endIso) e.end = t('form.errors.end');
    else if (startIso && endIso <= startIso) e.end = t('form.errors.endBeforeStart');
    if (deadlineIso && endIso && deadlineIso > endIso) e.deadline = t('form.errors.deadlineAfterEnd');
    if (form.venueMode === 'campus' ? !form.venue_id : !form.venue.trim()) e.venue = t('form.errors.venue');
    if (form.audience === 'department' && !form.department_id) e.department = t('form.errors.department');
    if (!Number.isInteger(capacity) || capacity < 0) e.capacity = t('form.errors.capacity');
    setErrors(e);
    if (Object.keys(e).length > 0) {
      toast.error(t('form.errors.fixBelow'));
      return null;
    }
    return {
      title: form.title.trim(),
      description: form.description.trim() || null,
      category_id: form.category_id || null,
      department_id: form.department_id ? Number(form.department_id) : null,
      start_date: startIso!,
      end_date: endIso!,
      registration_deadline: deadlineIso,
      venue_id: form.venueMode === 'campus' ? form.venue_id : null,
      venue: form.venueMode === 'campus' ? selectedVenue?.name ?? null : form.venue.trim(),
      max_attendees: capacity,
      audience: form.audience,
      registration_open: form.registration_open,
      image_url: form.image_url,
      status: event?.status ?? 'draft',
    };
  };

  const submit = async (status: EventStatus | 'save') => {
    const input = validate();
    if (!input) return;
    const finalStatus = status === 'save' ? event?.status ?? 'draft' : status;
    setSaving(status);
    try {
      const saved = event
        ? await updateEvent(event.id, { ...input, status: finalStatus })
        : await createEvent({ ...input, status: finalStatus }, userId);
      toast.success(
        !event ? (finalStatus === 'published' ? t('organiser.published') : t('form.draftSaved'))
          : event.status === 'draft' && finalStatus === 'published' ? t('organiser.published')
            : t('form.updated'),
      );
      navigate(`/events/${saved.id}`);
    } catch (error) {
      toast.error(errorMessage(error, t));
      setSaving(null);
    }
  };

  // Pressing Enter in a field never publishes by accident: drafts stay drafts.
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(event && event.status !== 'draft' ? 'save' : 'draft');
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error(t('form.imageType'));
    if (file.size > MAX_IMAGE_BYTES) return toast.error(t('form.imageTooLarge'));
    setUploading(true);
    try {
      set('image_url', await uploadEventImage(file, userId));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void pickFile(e.dataTransfer.files[0]);
  };

  const input = (name: FieldName) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `ef-${name}-error` : undefined,
  });
  const feedback = (name: FieldName) =>
    errors[name] ? (
      <div className="invalid-feedback d-block" id={`ef-${name}-error`}>
        {errors[name]}
      </div>
    ) : null;
  const invalid = (name: FieldName) => (errors[name] ? ' is-invalid' : '');

  const sectionTitle = (icon: string, key: 'basics' | 'schedule' | 'venue' | 'registration' | 'media', tone = '') => (
    <div className="form-section-title">
      <span className={`icon-tile ${tone}`}>
        <i className={`bi ${icon}`} aria-hidden="true" />
      </span>
      <div>
        <h2>{t(`form.sections.${key}.title`)}</h2>
        <p>{t(`form.sections.${key}.text`)}</p>
      </div>
    </div>
  );

  const busy = saving !== null || uploading;
  const isDraft = !event || event.status === 'draft';

  return (
    <>
      <PageBand
        title={event ? t('form.editTitle') : t('form.createTitle')}
        lead={event ? event.title : t('form.lead')}
        crumbs={[
          { label: t('organiser.title'), to: '/organiser' },
          ...(event ? [{ label: event.title, to: `/events/${event.id}` }] : []),
          { label: event ? t('form.editTitle') : t('form.createTitle') },
        ]}
      />
      <PageBody>
        <form className="row g-4" onSubmit={onSubmit} noValidate>
          <div className="col-lg-8">
            <div className="surface">
              <div className="form-section">
                {sectionTitle('bi-card-text', 'basics')}
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="ef-title">
                      {t('form.title')}
                    </label>
                    <input
                      id="ef-title"
                      className={`form-control form-control-lg${invalid('title')}`}
                      placeholder={t('form.titlePlaceholder')}
                      value={form.title}
                      maxLength={160}
                      onChange={(e) => set('title', e.target.value)}
                      {...input('title')}
                    />
                    {feedback('title')}
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="ef-description">
                      {t('form.description')}
                    </label>
                    <textarea
                      id="ef-description"
                      className="form-control"
                      rows={6}
                      placeholder={t('form.descriptionPlaceholder')}
                      value={form.description}
                      onChange={(e) => set('description', e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-category">
                      {t('form.category')}
                    </label>
                    <select id="ef-category" className="form-select" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                      <option value="">{t('form.chooseCategory')}</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {categoryLabel(t, c)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-department">
                      {t('form.department')}
                    </label>
                    <select
                      id="ef-department"
                      className={`form-select${invalid('department')}`}
                      value={form.department_id}
                      onChange={(e) => set('department_id', e.target.value)}
                      {...input('department')}
                    >
                      <option value="">{t('form.noDepartment')}</option>
                      {groupByCollege(departments).map(([college, list]) => (
                        <optgroup key={college} label={college}>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    {feedback('department')}
                  </div>
                </div>
              </div>

              <div className="form-section">
                {sectionTitle('bi-clock', 'schedule', 'gold')}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-start">
                      {t('form.start')}
                    </label>
                    <input
                      id="ef-start"
                      type="datetime-local"
                      className={`form-control${invalid('start')}`}
                      value={form.start}
                      onChange={(e) => set('start', e.target.value)}
                      {...input('start')}
                    />
                    {feedback('start')}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-end">
                      {t('form.end')}
                    </label>
                    <input
                      id="ef-end"
                      type="datetime-local"
                      className={`form-control${invalid('end')}`}
                      value={form.end}
                      min={form.start || undefined}
                      onChange={(e) => set('end', e.target.value)}
                      {...input('end')}
                    />
                    {feedback('end')}
                  </div>
                  {startIso && endIso && endIso > startIso && (
                    <div className="col-12">
                      <div className="surface-muted px-3 py-2 small d-flex gap-2 align-items-center">
                        <i className="bi bi-calendar-check text-primary" aria-hidden="true" />
                        {f.range(startIso, endIso, 'full')}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-section">
                {sectionTitle('bi-geo-alt', 'venue', 'green')}
                <div className="segmented mb-3" role="group" aria-label={t('form.venue')}>
                  <button type="button" className={form.venueMode === 'campus' ? 'active' : ''} aria-pressed={form.venueMode === 'campus'} onClick={() => set('venueMode', 'campus')}>
                    <i className="bi bi-building me-1" aria-hidden="true" />
                    {t('form.chooseVenue')}
                  </button>
                  <button type="button" className={form.venueMode === 'custom' ? 'active' : ''} aria-pressed={form.venueMode === 'custom'} onClick={() => set('venueMode', 'custom')}>
                    <i className="bi bi-pencil me-1" aria-hidden="true" />
                    {t('form.otherVenue')}
                  </button>
                </div>
                {form.venueMode === 'campus' ? (
                  <>
                    <label className="form-label visually-hidden" htmlFor="ef-venue">
                      {t('form.venue')}
                    </label>
                    <select
                      id="ef-venue"
                      className={`form-select${invalid('venue')}`}
                      value={form.venue_id}
                      onChange={(e) => set('venue_id', e.target.value)}
                      {...input('venue')}
                    >
                      <option value="">{t('form.chooseVenue')}</option>
                      {venues
                        .filter((v) => v.is_active || v.id === form.venue_id)
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                            {v.location ? ` — ${v.location}` : ''}
                          </option>
                        ))}
                    </select>
                    {feedback('venue')}
                    {selectedVenue && selectedVenue.capacity > 0 && (
                      <div className="form-text">{t('form.venueCapacityHint', { count: selectedVenue.capacity })}</div>
                    )}
                    {checkVenue && (
                      <div className="mt-3" aria-live="polite">
                        {conflicts.loading ? (
                          <div className="small text-secondary">
                            <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                            {t('form.checkingVenue')}
                          </div>
                        ) : clash ? (
                          <div className="alert alert-warning d-flex gap-2 mb-0 py-2 small">
                            <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                            <span>
                              {t('form.venueConflict', { title: clash.title, time: f.range(clash.start_date, clash.end_date) })}
                            </span>
                          </div>
                        ) : conflicts.data ? (
                          <div className="small text-success fw-semibold">
                            <i className="bi bi-check-circle me-2" aria-hidden="true" />
                            {t('form.venueFree')}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <label className="form-label" htmlFor="ef-venue-name">
                      {t('form.venueName')}
                    </label>
                    <input
                      id="ef-venue-name"
                      className={`form-control${invalid('venue')}`}
                      placeholder={t('form.venueNamePlaceholder')}
                      value={form.venue}
                      onChange={(e) => set('venue', e.target.value)}
                      {...input('venue')}
                    />
                    {feedback('venue')}
                  </>
                )}
              </div>

              <div className="form-section">
                {sectionTitle('bi-person-check', 'registration', 'amber')}
                <fieldset className="mb-4">
                  <legend className="form-label">{t('form.audience')}</legend>
                  <div className="row g-3">
                    {(['everyone', 'department'] as const).map((value) => {
                      const key = value === 'everyone' ? 'audienceEveryone' : 'audienceDepartment';
                      return (
                        <div className="col-sm-6" key={value}>
                          <label className={`choice-card position-relative${form.audience === value ? ' selected' : ''}`}>
                            <input type="radio" name="audience" value={value} checked={form.audience === value} onChange={() => set('audience', value)} />
                            <span className="icon-tile">
                              <i className={`bi ${value === 'everyone' ? 'bi-globe2' : 'bi-mortarboard'}`} aria-hidden="true" />
                            </span>
                            <span>
                              <span className="choice-title d-block">{t(`form.${key}.title`)}</span>
                              <span className="choice-text d-block">{t(`form.${key}.text`)}</span>
                            </span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-capacity">
                      {t('form.capacity')}
                    </label>
                    <input
                      id="ef-capacity"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      className={`form-control${invalid('capacity')}`}
                      value={form.max_attendees}
                      onChange={(e) => set('max_attendees', e.target.value)}
                      {...input('capacity')}
                    />
                    <div className="form-text">{t('form.capacityHint')}</div>
                    {feedback('capacity')}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="ef-deadline">
                      {t('form.deadline')} <span className="text-secondary fw-normal small">({t('common.optional')})</span>
                    </label>
                    <input
                      id="ef-deadline"
                      type="datetime-local"
                      className={`form-control${invalid('deadline')}`}
                      value={form.deadline}
                      max={form.end || undefined}
                      onChange={(e) => set('deadline', e.target.value)}
                      {...input('deadline')}
                    />
                    <div className="form-text">{t('form.deadlineHint')}</div>
                    {feedback('deadline')}
                  </div>
                  <div className="col-12">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        role="switch"
                        id="ef-open"
                        checked={form.registration_open}
                        onChange={(e) => set('registration_open', e.target.checked)}
                      />
                      <label className="form-check-label fw-semibold" htmlFor="ef-open">
                        {t('form.registrationOpen')}
                      </label>
                      <div className="form-text mt-0">{t('form.registrationOpenHint')}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="sticky-aside d-grid gap-4">
              <div className="surface">
                <div className="form-section">
                  {sectionTitle('bi-image', 'media')}
                  <input
                    ref={fileInput}
                    type="file"
                    accept={IMAGE_TYPES.join(',')}
                    className="d-none"
                    id="ef-image"
                    onChange={(e) => void pickFile(e.target.files?.[0])}
                  />
                  {form.image_url ? (
                    <div>
                      <img src={form.image_url} alt="" className="w-100 rounded-3 mb-3" style={{ aspectRatio: '16 / 9', objectFit: 'cover' }} />
                      <div className="d-flex gap-2">
                        <button type="button" className="btn btn-sm btn-soft flex-fill" onClick={() => fileInput.current?.click()} disabled={uploading}>
                          <i className="bi bi-arrow-repeat me-1" aria-hidden="true" />
                          {t('form.replaceImage')}
                        </button>
                        <button type="button" className="btn btn-sm btn-light flex-fill" onClick={() => set('image_url', null)} disabled={uploading}>
                          <i className="bi bi-trash3 me-1" aria-hidden="true" />
                          {t('form.removeImage')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`upload-drop${dragging ? ' dragging' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={onDrop}
                    >
                      <i className="bi bi-cloud-arrow-up fs-2 text-primary" aria-hidden="true" />
                      <div className="mt-2">
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => fileInput.current?.click()} disabled={uploading}>
                          {uploading ? t('form.uploading') : t('form.chooseImage')}
                        </button>
                      </div>
                      <div className="small text-secondary mt-2">{t('form.dropHere')}</div>
                    </div>
                  )}
                  {uploading && (
                    <div className="small text-secondary mt-2">
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      {t('form.uploading')}
                    </div>
                  )}
                  <div className="form-text mt-2">{t('form.imageHint')}</div>
                </div>
              </div>

              <div className="surface p-4">
                {event && (
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="small-caps text-secondary">{t('form.statusLabel')}</span>
                    <span className={`status-pill ${event.status === 'published' ? 'success' : event.status === 'cancelled' ? 'danger' : 'neutral'}`}>
                      {t(`state.${event.status}`)}
                    </span>
                  </div>
                )}
                <div className="d-grid gap-2">
                  {isDraft ? (
                    <>
                      <button type="button" className="btn btn-gold btn-lg" disabled={busy} onClick={() => void submit('published')}>
                        {saving === 'published' ? (
                          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                        ) : (
                          <i className="bi bi-send me-2" aria-hidden="true" />
                        )}
                        {t('form.publish')}
                      </button>
                      <button type="submit" className="btn btn-outline-secondary" disabled={busy}>
                        {saving === 'draft' && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                        {t('form.saveDraft')}
                      </button>
                    </>
                  ) : (
                    <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                      {saving === 'save' && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                      {t('form.saveChanges')}
                    </button>
                  )}
                  <Link to={event ? `/events/${event.id}` : '/organiser'} className="btn btn-link text-secondary text-decoration-none">
                    {t('common.cancel')}
                  </Link>
                </div>
                <p className="small text-secondary mb-0 mt-2">
                  <i className="bi bi-info-circle me-1" aria-hidden="true" />
                  {t('form.statusHint')}
                </p>
              </div>
            </div>
          </div>
        </form>
      </PageBody>
    </>
  );
}
