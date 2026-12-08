import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useNotifications } from '../../contexts/notifications';
import { useToast } from '../../contexts/toast';
import { firstName, initials } from '../../lib/display';
import { Dropdown } from '../ui/Dropdown';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Topbar() {
  const { t } = useTranslation();
  return (
    <div className="topbar">
      <div className="container d-flex align-items-center justify-content-between gap-3 py-1">
        <span className="d-none d-md-inline-flex align-items-center gap-2 text-truncate">
          <i className="bi bi-bank2 text-gold" aria-hidden="true" />
          {t('meta.university')}
        </span>
        <div className="d-flex align-items-center gap-3 ms-auto ms-md-0">
          <LanguageSwitcher />
          <Link to="/help" className="d-none d-sm-inline">
            <i className="bi bi-question-circle me-1" aria-hidden="true" />
            {t('nav.help')}
          </Link>
          <a href="https://lasustech.edu.ng" target="_blank" rel="noreferrer" className="d-none d-lg-inline">
            {t('nav.officialSite')}
            <i className="bi bi-box-arrow-up-right ms-1 small" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

function UserMenu() {
  const { t } = useTranslation();
  const { profile, user, isStaff, isAdmin, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const name = profile?.full_name || user?.email || '';
  const first = firstName(name);

  const handleSignOut = async () => {
    // Leave members-only pages first, so signing out lands on the home page
    // rather than bouncing to the sign-in page.
    navigate('/', { replace: true });
    await signOut();
    toast.info(t('auth.signedOut'));
  };

  return (
    <Dropdown
      buttonClassName="user-chip"
      ariaLabel={t('nav.account')}
      menuClassName="mt-2"
      label={
        <>
          <span className="avatar">{initials(name)}</span>
          <span className="d-none d-xl-inline small fw-semibold text-truncate" style={{ maxWidth: '8rem' }}>
            {first}
          </span>
          <i className="bi bi-chevron-down small opacity-75" aria-hidden="true" />
        </>
      }
    >
      <div className="px-3 pt-2 pb-3 border-bottom mb-2" style={{ minWidth: '15rem' }}>
        <div className="fw-bold text-truncate">{name}</div>
        <div className="small text-secondary text-truncate">{profile ? t(`roles.${profile.role}`) : user?.email}</div>
      </div>
      <Link className="dropdown-item" to="/profile">
        <i className="bi bi-person me-2" aria-hidden="true" />
        {t('nav.profile')}
      </Link>
      <Link className="dropdown-item" to="/tickets">
        <i className="bi bi-ticket-perforated me-2" aria-hidden="true" />
        {t('nav.myTickets')}
      </Link>
      <Link className="dropdown-item" to="/saved">
        <i className="bi bi-bookmark me-2" aria-hidden="true" />
        {t('nav.saved')}
      </Link>
      <Link className="dropdown-item" to="/notifications">
        <i className="bi bi-bell me-2" aria-hidden="true" />
        {t('nav.notifications')}
      </Link>
      {isStaff && (
        <>
          <div className="dropdown-divider" />
          <Link className="dropdown-item" to="/organiser">
            <i className="bi bi-kanban me-2" aria-hidden="true" />
            {t('nav.organiserDashboard')}
          </Link>
          <Link className="dropdown-item" to="/events/new">
            <i className="bi bi-plus-circle me-2" aria-hidden="true" />
            {t('nav.createEvent')}
          </Link>
        </>
      )}
      {isAdmin && (
        <Link className="dropdown-item" to="/admin">
          <i className="bi bi-shield-check me-2" aria-hidden="true" />
          {t('nav.adminPanel')}
        </Link>
      )}
      <div className="dropdown-divider" />
      <button type="button" className="dropdown-item text-danger" onClick={() => void handleSignOut()}>
        <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
        {t('nav.signOut')}
      </button>
    </Dropdown>
  );
}

export function Header() {
  const { t } = useTranslation();
  const { user, isStaff, isAdmin } = useAuth();
  const { unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = [
    { to: '/', label: t('nav.home'), icon: 'bi-house', end: true },
    { to: '/events', label: t('nav.events'), icon: 'bi-calendar-event' },
    { to: '/calendar', label: t('nav.calendar'), icon: 'bi-calendar3' },
    ...(user ? [{ to: '/tickets', label: t('nav.myTickets'), icon: 'bi-ticket-perforated' }] : []),
    ...(isStaff ? [{ to: '/organiser', label: t('nav.organiser'), icon: 'bi-kanban' }] : []),
    ...(isAdmin ? [{ to: '/admin', label: t('nav.admin'), icon: 'bi-shield-check' }] : []),
  ];

  return (
    <header className="site-header">
      <nav className="navbar navbar-expand-lg navbar-dark" aria-label="Main">
        <div className="container">
          <Link to="/" className="brand me-lg-4" onClick={close}>
            <img src="/images/laspo.jpg" alt="" className="brand-crest" width={46} height={46} />
            <span>
              <span className="brand-name d-block">{t('meta.universityShort')}</span>
              <span className="brand-sub d-block">{t('meta.shortName')}</span>
            </span>
          </Link>

          <div className="d-flex align-items-center gap-2 order-lg-last ms-auto">
            {user && (
              <Link
                to="/notifications"
                className="header-icon-btn"
                aria-label={`${t('nav.notifications')}${unread ? ` (${unread})` : ''}`}
                onClick={close}
              >
                <i className="bi bi-bell" aria-hidden="true" />
                {unread > 0 && <span className="badge-dot">{unread > 99 ? '99+' : unread}</span>}
              </Link>
            )}
            {user ? (
              <UserMenu />
            ) : (
              <div className="d-none d-sm-flex align-items-center gap-2">
                <Link to="/login" className="btn btn-ghost-light btn-sm px-3">
                  {t('nav.signIn')}
                </Link>
                <Link to="/register" className="btn btn-gold btn-sm px-3">
                  {t('nav.signUp')}
                </Link>
              </div>
            )}
            <button
              type="button"
              className="navbar-toggler"
              aria-controls="main-nav"
              aria-expanded={open}
              aria-label={t('nav.menu')}
              onClick={() => setOpen((v) => !v)}
            >
              <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true" />
            </button>
          </div>

          <div className={`collapse navbar-collapse${open ? ' show' : ''}`} id="main-nav">
            <ul className="navbar-nav me-auto gap-lg-1">
              {links.map((link) => (
                <li className="nav-item" key={link.to}>
                  <NavLink to={link.to} end={link.end} className="nav-link" onClick={close}>
                    <i className={`bi ${link.icon} me-2 d-lg-none`} aria-hidden="true" />
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {!user && (
              <div className="d-flex d-sm-none gap-2 pt-3">
                <Link to="/login" className="btn btn-ghost-light flex-fill" onClick={close}>
                  {t('nav.signIn')}
                </Link>
                <Link to="/register" className="btn btn-gold flex-fill" onClick={close}>
                  {t('nav.signUp')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
