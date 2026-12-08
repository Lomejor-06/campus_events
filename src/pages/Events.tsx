import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { categoryIcon, categoryLabel, categoryStyle } from '../lib/display';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useQuery } from '../lib/useQuery';
import { listEvents, type SortOrder, type WhenFilter } from '../services/events';
import { getCategories, getDepartments, groupByCollege } from '../services/reference';
import { EventCard } from '../components/events/EventCard';
import { PageBand, PageBody } from '../components/layout/PageBand';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/ui/States';

const PAGE_SIZE = 12;
const WHEN: WhenFilter[] = ['upcoming', 'week', 'month', 'past'];
const SORTS: SortOrder[] = ['soonest', 'popular', 'newest'];

export default function Events() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const categoryParam = params.get('category') ?? '';
  const deptParam = params.get('dept') ?? '';
  const when = (WHEN as string[]).includes(params.get('when') ?? '') ? (params.get('when') as WhenFilter) : 'upcoming';
  const sort = (SORTS as string[]).includes(params.get('sort') ?? '') ? (params.get('sort') as SortOrder) : 'soonest';
  const pages = Math.max(1, Math.min(20, Number(params.get('pages')) || 1));
  const [draft, setDraft] = useState(q);
  useDocumentTitle(t('nav.events'));

  const reference = useQuery('reference', () => Promise.all([getCategories(), getDepartments()]));
  const [categories, departments] = reference.data ?? [[], []];
  const category = categories.find((c) => c.slug === categoryParam || c.id === categoryParam) ?? null;
  const department = departments.find((d) => String(d.id) === deptParam || d.code === deptParam) ?? null;
  const waitingForReference = (!!categoryParam || !!deptParam) && !reference.data;

  const key = waitingForReference
    ? null
    : JSON.stringify({ q, c: category?.id ?? null, d: department?.id ?? null, when, sort, pages });
  const results = useQuery(
    key,
    () =>
      listEvents({
        search: q,
        categoryId: category?.id,
        departmentId: department?.id,
        when,
        sort,
        limit: PAGE_SIZE * pages,
      }),
    { keepPrevious: true },
  );

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    if (!('pages' in changes)) next.delete('pages');
    setParams(next, { replace: true });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update({ q: draft.trim() || null });
  };

  const hasFilters = !!(q || category || department || when !== 'upcoming' || sort !== 'soonest');
  const events = results.data?.events ?? [];
  const total = results.data?.total ?? 0;

  return (
    <>
      <PageBand title={t('events.title')} lead={t('events.lead')} crumbs={[{ label: t('nav.events') }]} />
      <PageBody>
        <div className="surface p-3 p-md-4 mb-4">
          <form className="row g-2 g-md-3 align-items-end" role="search" onSubmit={submit}>
            <div className="col-lg-5">
              <label className="form-label small" htmlFor="event-search">
                {t('common.search')}
              </label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  id="event-search"
                  type="search"
                  className="form-control border-start-0 ps-0"
                  placeholder={t('events.searchPlaceholder')}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (!e.target.value && q) update({ q: null });
                  }}
                />
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <label className="form-label small" htmlFor="event-dept">
                {t('events.filters.department')}
              </label>
              <select
                id="event-dept"
                className="form-select"
                value={department ? String(department.id) : ''}
                onChange={(e) => update({ dept: e.target.value || null })}
              >
                <option value="">{t('events.filters.allDepartments')}</option>
                {groupByCollege(departments).map(([college, list]) => (
                  <optgroup label={college} key={college}>
                    {list.map((d) => (
                      <option value={d.id} key={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-lg-2">
              <label className="form-label small" htmlFor="event-sort">
                {t('events.filters.sort')}
              </label>
              <select id="event-sort" className="form-select" value={sort} onChange={(e) => update({ sort: e.target.value === 'soonest' ? null : e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`events.filters.${s}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-lg-2 d-grid">
              <button type="submit" className="btn btn-primary">
                {t('common.search')}
              </button>
            </div>
          </form>

          <div className="d-flex flex-column flex-xl-row gap-3 mt-3 pt-3 border-top">
            <div className="segmented flex-shrink-0 overflow-auto" role="group" aria-label={t('events.filters.when')}>
              {WHEN.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={when === w ? 'active' : ''}
                  aria-pressed={when === w}
                  onClick={() => update({ when: w === 'upcoming' ? null : w })}
                >
                  {t(`events.filters.${w}`)}
                </button>
              ))}
            </div>
            <div className="chip-scroll" role="group" aria-label={t('events.filters.category')}>
              <button
                type="button"
                className={`chip${!category ? ' active' : ''}`}
                aria-pressed={!category}
                onClick={() => update({ category: null })}
              >
                {t('events.filters.allCategories')}
              </button>
              {categories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className={`chip${category?.id === c.id ? ' active' : ''}`}
                  aria-pressed={category?.id === c.id}
                  style={categoryStyle(c)}
                  onClick={() => update({ category: category?.id === c.id ? null : c.slug ?? c.id })}
                >
                  <i className={`bi ${categoryIcon(c)}`} style={{ color: category?.id === c.id ? undefined : 'var(--cat)' }} aria-hidden="true" />
                  {categoryLabel(t, c)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center justify-content-between mb-3" aria-live="polite">
          <span className="fw-semibold text-secondary">
            {results.data ? t('events.results', { count: total }) : t('common.loading')}
            {results.loading && results.data && <span className="spinner-border spinner-border-sm ms-2 text-primary" aria-hidden="true" />}
          </span>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none"
              onClick={() => {
                setDraft('');
                setParams(new URLSearchParams(), { replace: true });
              }}
            >
              <i className="bi bi-x-circle me-1" aria-hidden="true" />
              {t('common.clearFilters')}
            </button>
          )}
        </div>

        {results.error ? (
          <div className="surface">
            <ErrorState error={results.error} onRetry={results.reload} />
          </div>
        ) : !results.data ? (
          <CardGridSkeleton />
        ) : events.length === 0 ? (
          <div className="surface">
            <EmptyState icon="bi-search" title={t('events.noResults.title')} text={t('events.noResults.text')} />
          </div>
        ) : (
          <div className="row g-4" style={{ opacity: results.loading ? 0.6 : 1, transition: 'opacity 0.2s' }}>
            {events.map((event) => (
              <div className="col-md-6 col-xl-4" key={event.id}>
                <EventCard event={event} />
              </div>
            ))}
          </div>
        )}

        {events.length > 0 && events.length < total && (
          <div className="text-center mt-5">
            <button
              type="button"
              className="btn btn-outline-primary px-5"
              disabled={results.loading}
              onClick={() => update({ pages: String(pages + 1) })}
            >
              {results.loading && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {t('common.loadMore')}
            </button>
          </div>
        )}
      </PageBody>
    </>
  );
}
