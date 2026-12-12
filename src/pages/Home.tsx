import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/auth';
import { LANGUAGES, MAIN_LANGUAGES, MORE_LANGUAGES, NIGERIAN_LANGUAGE_COUNT } from '../i18n/languages';
import { useFormat } from '../i18n/useFormat';
import { categoryIcon, categoryLabel, categoryStyle } from '../lib/display';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useQuery } from '../lib/useQuery';
import { homeStats, listEvents, upcomingCountsByCategory } from '../services/events';
import { getCategories, getDepartments } from '../services/reference';
import { EventCard } from '../components/events/EventCard';
import { DateBadge } from '../components/events/EventParts';
import { CardGridSkeleton, EmptyState } from '../components/ui/States';

async function loadHome() {
  const [upcoming, stats, categories, counts, departments] = await Promise.all([
    listEvents({ when: 'upcoming', limit: 6 }),
    homeStats(),
    getCategories(),
    upcomingCountsByCategory(),
    getDepartments(),
  ]);
  return { events: upcoming.events, stats, categories, counts, departmentCount: departments.length };
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const f = useFormat();
  const navigate = useNavigate();
  const { isStaff, user, saveLanguage } = useAuth();
  const [search, setSearch] = useState('');
  const { data, loading } = useQuery('home', loadHome);
  useDocumentTitle(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
  };

  const nextUp = data?.events.slice(0, 3) ?? [];
  const stats = [
    { icon: 'bi-calendar-event', value: data?.stats.upcoming, label: t('home.stats.upcoming'), tone: '' },
    { icon: 'bi-ticket-perforated', value: data?.stats.registrations, label: t('home.stats.registrations'), tone: 'gold' },
    { icon: 'bi-buildings', value: data?.departmentCount, label: t('home.stats.departments'), tone: 'green' },
    { icon: 'bi-translate', value: LANGUAGES.length, label: t('home.stats.languages'), tone: 'navy' },
  ];

  return (
    <>
      <section className="hero">
        <div className="container position-relative">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-7 reveal">
              <div className="eyebrow on-dark mb-3">{t('home.hero.eyebrow')}</div>
              <h1 className="mb-3 text-balance">{t('home.hero.title')}</h1>
              <p className="hero-lead mb-4">{t('home.hero.lead')}</p>
              <form className="hero-search mb-4" role="search" onSubmit={submit}>
                <span className="search-icon">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder={t('home.hero.searchPlaceholder')}
                  aria-label={t('home.hero.searchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary px-4">
                  {t('home.hero.searchButton')}
                </button>
              </form>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/events" className="btn btn-gold btn-lg">
                  <i className="bi bi-grid me-2" aria-hidden="true" />
                  {t('home.hero.browse')}
                </Link>
                <Link to="/calendar" className="btn btn-ghost-light btn-lg">
                  <i className="bi bi-calendar3 me-2" aria-hidden="true" />
                  {t('home.hero.calendar')}
                </Link>
              </div>
            </div>

            <div className="col-lg-5 reveal" style={{ animationDelay: '0.12s' }}>
              <div className="glass-panel p-3 p-md-4">
                <div className="d-flex align-items-center justify-content-between px-2 mb-2">
                  <span className="small-caps text-gold">{t('home.hero.nextUp')}</span>
                  <i className="bi bi-stars text-gold" aria-hidden="true" />
                </div>
                {loading && !data ? (
                  <div className="d-grid gap-2 p-2" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="skeleton" style={{ height: 58, opacity: 0.25 }} />
                    ))}
                  </div>
                ) : nextUp.length === 0 ? (
                  <p className="text-white-50 px-2 py-3 mb-0">{t('home.hero.noUpcoming')}</p>
                ) : (
                  <div className="d-grid gap-1">
                    {nextUp.map((event) => (
                      <Link key={event.id} to={`/events/${event.id}`} className="next-item">
                        <DateBadge value={event.start_date} variant="static sm" />
                        <span className="min-w-0 flex-grow-1">
                          <span className="d-block fw-semibold text-truncate">{event.title}</span>
                          <span className="d-block small text-white-50 text-truncate">
                            {f.time(event.start_date)}
                            {event.venue ? ` · ${event.venue}` : ''}
                          </span>
                        </span>
                        <i className="bi bi-chevron-right opacity-50" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
                <div className="border-top border-white border-opacity-10 mt-2 pt-2 text-center">
                  <Link to="/events" className="small text-white-50 text-decoration-none">
                    {t('home.hero.viewAll')} <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container stat-strip">
        <div className="surface">
          <div className="row g-0">
            {stats.map((s) => (
              <div className="col-6 col-md-3 stat" key={s.label}>
                <span className={`icon-tile ${s.tone}`}>
                  <i className={`bi ${s.icon}`} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="stat-value">{s.value === undefined ? '—' : f.number(s.value)}</div>
                  <div className="stat-label text-truncate">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="container pt-5 mt-2">
        <div className="mb-4">
          <div className="eyebrow">{t('home.categories.eyebrow')}</div>
          <h2 className="section-title">{t('home.categories.title')}</h2>
          <p className="section-lead mb-0">{t('home.categories.lead')}</p>
        </div>
        <div className="row g-3">
          {(data?.categories ?? []).map((category) => {
            const count = data?.counts[category.id] ?? 0;
            return (
              <div className="col-sm-6 col-lg-4 col-xl-3" key={category.id}>
                <Link
                  to={`/events?category=${encodeURIComponent(category.slug ?? category.id)}`}
                  className="surface surface-hover category-tile"
                  style={categoryStyle(category)}
                >
                  <span className="icon-tile">
                    <i className={`bi ${categoryIcon(category)}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="cat-name d-block">{categoryLabel(t, category)}</span>
                    <span className="cat-count">{count > 0 ? t('home.categories.count', { count }) : t('home.categories.none')}</span>
                  </span>
                </Link>
              </div>
            );
          })}
          {!data &&
            Array.from({ length: 8 }, (_, i) => (
              <div className="col-sm-6 col-lg-4 col-xl-3" key={i}>
                <div className="skeleton" style={{ height: 76 }} />
              </div>
            ))}
        </div>
      </section>

      <section className="container py-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
          <div>
            <div className="eyebrow">{t('home.featured.eyebrow')}</div>
            <h2 className="section-title">{t('home.featured.title')}</h2>
            <p className="section-lead mb-0">{t('home.featured.lead')}</p>
          </div>
          <Link to="/events" className="btn btn-soft flex-shrink-0">
            {t('common.viewAll')} <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
          </Link>
        </div>
        {!data ? (
          <CardGridSkeleton count={3} />
        ) : data.events.length === 0 ? (
          <div className="surface">
            <EmptyState icon="bi-calendar2-heart" title={t('home.featured.title')} text={t('home.featured.empty')} />
          </div>
        ) : (
          <div className="row g-4">
            {data.events.map((event) => (
              <div className="col-md-6 col-xl-4" key={event.id}>
                <EventCard event={event} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border-top border-bottom py-5">
        <div className="container py-lg-3">
          <div className="text-center mb-5">
            <div className="eyebrow justify-content-center">{t('home.how.eyebrow')}</div>
            <h2 className="section-title">{t('home.how.title')}</h2>
          </div>
          <div className="row g-4">
            {(['discover', 'register', 'attend'] as const).map((step, i) => (
              <div className="col-md-4" key={step}>
                <div className="surface feature-card text-center text-md-start">
                  <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-3">
                    <span className={`icon-tile lg ${i === 1 ? 'gold' : i === 2 ? 'green' : ''}`}>
                      <i className={`bi ${['bi-search', 'bi-pencil-square', 'bi-qr-code-scan'][i]}`} aria-hidden="true" />
                    </span>
                    <span className="font-display fs-1 text-secondary opacity-25 fw-bold">0{i + 1}</span>
                  </div>
                  <h3>{t(`home.how.steps.${step}.title`)}</h3>
                  <p>{t(`home.how.steps.${step}.text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4 g-lg-5 align-items-start py-lg-3">
          <div className="col-lg-5 sticky-lg-top" style={{ top: '6.5rem' }}>
            <div className="eyebrow">{t('home.languages.eyebrow')}</div>
            <h2 className="section-title">{t('home.languages.title')}</h2>
            <p className="section-lead">{t('home.languages.lead', { total: NIGERIAN_LANGUAGE_COUNT })}</p>
            <p className="small text-secondary mb-2">
              <i className="bi bi-info-circle me-1" aria-hidden="true" />
              {t('languages.reviewNote')}
            </p>
            <p className="small text-secondary mb-0">
              <i className="bi bi-pencil-square me-1" aria-hidden="true" />
              {t('languages.draftNote')}
            </p>
          </div>
          <div className="col-lg-7">
            <div className="d-grid gap-2">
              {MAIN_LANGUAGES.map((lang) => {
                const active = i18n.language === lang.code;
                return (
                  <button
                    type="button"
                    key={lang.code}
                    className={`lang-sample text-start w-100${active ? ' border-primary' : ''}`}
                    onClick={() => void saveLanguage(lang.code)}
                    aria-pressed={active}
                  >
                    <span className="min-w-0">
                      <span className="sample-text d-block" lang={lang.code}>
                        {lang.greeting}
                      </span>
                      <span className="small text-secondary">
                        {lang.native} · {lang.english}
                      </span>
                    </span>
                    {active ? (
                      <span className="status-pill success flex-shrink-0">
                        <i className="bi bi-check2" aria-hidden="true" />
                        {t('languages.inUse')}
                      </span>
                    ) : (
                      <span className="btn btn-sm btn-soft flex-shrink-0">{t('languages.use')}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <h3 className="lang-group-title">
              {t('languages.groupMore')}
              <span className="lang-draft-pill">{t('languages.draft')}</span>
            </h3>
            <div className="lang-chips">
              {MORE_LANGUAGES.map((lang) => {
                const active = i18n.language === lang.code;
                return (
                  <button
                    type="button"
                    key={lang.code}
                    className={`lang-chip${active ? ' active' : ''}`}
                    onClick={() => void saveLanguage(lang.code)}
                    aria-pressed={active}
                  >
                    <span className="lang-chip-greeting" lang={lang.code}>
                      {lang.greeting}
                    </span>
                    <span className="lang-chip-name">
                      <span lang={lang.code}>{lang.native}</span>
                      {lang.english !== lang.native && <> · {lang.english}</>}
                    </span>
                    {active && <i className="bi bi-check-circle-fill lang-chip-check" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="container pb-5">
        <div className="band-cta p-4 p-md-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <div className="eyebrow on-dark mb-2">{t('nav.organiser')}</div>
              <h2 className="mb-2">{t('home.organisers.title')}</h2>
              <p className="text-white-50 mb-0 fs-5">{t('home.organisers.text')}</p>
            </div>
            <div className="col-lg-4 text-lg-end">
              {isStaff ? (
                <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                  <Link to="/events/new" className="btn btn-gold btn-lg">
                    <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                    {t('home.organisers.create')}
                  </Link>
                  <Link to="/organiser" className="btn btn-ghost-light btn-lg">
                    {t('home.organisers.dashboard')}
                  </Link>
                </div>
              ) : (
                !user && (
                  <Link to="/register?role=lecturer" className="btn btn-gold btn-lg">
                    <i className="bi bi-person-badge me-2" aria-hidden="true" />
                    {t('home.organisers.join')}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
