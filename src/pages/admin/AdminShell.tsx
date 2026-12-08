import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageBand, PageBody } from '../../components/layout/PageBand';

export default function AdminShell() {
  const { t } = useTranslation();
  const links = [
    { to: '/admin', end: true, label: t('admin.nav.overview'), icon: 'bi-speedometer2' },
    { to: '/admin/users', label: t('admin.nav.users'), icon: 'bi-people' },
    { to: '/admin/events', label: t('admin.nav.events'), icon: 'bi-calendar-event' },
    { to: '/admin/broadcast', label: t('admin.nav.broadcast'), icon: 'bi-megaphone' },
    { to: '/admin/settings', label: t('admin.nav.settings'), icon: 'bi-sliders' },
  ];
  return (
    <>
      <PageBand title={t('admin.title')} eyebrow={t('meta.appName')} crumbs={[{ label: t('admin.title') }]} compact />
      <PageBody>
        <nav className="sub-nav mb-4" aria-label={t('admin.title')}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              <i className={`bi ${link.icon}`} aria-hidden="true" />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </PageBody>
    </>
  );
}

export function AdminHeading({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
      <div>
        <h2 className="section-title mb-1">{title}</h2>
        {lead && <p className="section-lead mb-0">{lead}</p>}
      </div>
      {actions && <div className="d-flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
