import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { LANGUAGES, isLanguageCode } from '../../i18n/languages';
import { useFormat } from '../../i18n/useFormat';
import { initials } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { changePassword, updateProfile } from '../../services/auth';
import { listMyRegistrations } from '../../services/registrations';
import { countSavedEvents } from '../../services/saved';
import { getDepartments, groupByCollege } from '../../services/reference';
import { PasswordInput, PasswordMeter } from '../../components/auth/PasswordInput';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { ErrorState } from '../../components/ui/States';
import type { Profile as ProfileRow } from '../../types';

export default function Profile() {
  const { profile, user } = useAuth();
  const { t } = useTranslation();
  useDocumentTitle(t('profile.title'));
  if (!profile || !user) {
    return (
      <div className="container py-5">
        <div className="surface">
          <ErrorState error={new Error('profile')} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }
  return <ProfileView profile={profile} userId={user.id} />;
}

function ProfileView({ profile, userId }: { profile: ProfileRow; userId: string }) {
  const { t, i18n } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const { setProfile, saveLanguage } = useAuth();
  const departments = useQuery('departments', getDepartments);
  const summary = useQuery(`profile-summary:${userId}`, async () => {
    const [registrations, saved] = await Promise.all([listMyRegistrations(userId), countSavedEvents(userId)]);
    return {
      registrations: registrations.length,
      attended: registrations.filter((r) => r.checked_in_at).length,
      saved,
    };
  });

  const isStudent = profile.role === 'student';
  const [form, setForm] = useState({
    full_name: profile.full_name ?? '',
    phone: profile.phone ?? '',
    department_id: profile.department_id ? String(profile.department_id) : '',
    id_number: (isStudent ? profile.matric_number : profile.staff_id) ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [password, setPassword] = useState({ next: '', confirm: '' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);

  const saveDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (form.full_name.trim().length < 3) {
      toast.error(t('auth.validation.required'));
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile(userId, {
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || null,
        department_id: form.department_id ? Number(form.department_id) : null,
        ...(isStudent ? { matric_number: form.id_number.trim() || null } : { staff_id: form.id_number.trim() || null }),
      });
      setProfile(updated);
      toast.success(t('profile.updated'));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (password.next.length < 8) return setPasswordError(t('auth.validation.passwordLength'));
    if (password.next !== password.confirm) return setPasswordError(t('auth.validation.passwordMatch'));
    setPasswordError(null);
    setChanging(true);
    try {
      await changePassword(password.next);
      setPassword({ next: '', confirm: '' });
      toast.success(t('profile.passwordChanged'));
    } catch (error) {
      setPasswordError(errorMessage(error, t));
    } finally {
      setChanging(false);
    }
  };

  const stats = [
    { label: t('profile.summary.registrations'), value: summary.data?.registrations, icon: 'bi-ticket-perforated', tone: '' },
    { label: t('profile.summary.attended'), value: summary.data?.attended, icon: 'bi-check2-circle', tone: 'green' },
    { label: t('profile.summary.saved'), value: summary.data?.saved, icon: 'bi-bookmark', tone: 'gold' },
  ];

  return (
    <>
      <PageBand
        eyebrow={t('profile.title')}
        title={
          <span className="d-flex align-items-center gap-3">
            <span className="avatar lg flex-shrink-0" aria-hidden="true">{initials(profile.full_name)}</span>
            <span className="min-w-0 text-truncate">{profile.full_name}</span>
          </span>
        }
        lead={`${t(`roles.${profile.role}`)} · ${t('profile.memberSince', { date: f.date(profile.created_at, 'monthYear') })}`}
        crumbs={[{ label: t('profile.title') }]}
      />
      <PageBody>
        <div className="row g-4">
          <div className="col-lg-8">
            <form className="surface mb-4" onSubmit={(e) => void saveDetails(e)} noValidate>
              <div className="form-section">
                <div className="form-section-title">
                  <span className="icon-tile">
                    <i className="bi bi-person-vcard" aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{t('profile.personal')}</h2>
                    <p>{t('profile.lead')}</p>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="p-name">
                      {t('profile.fullName')}
                    </label>
                    <input
                      id="p-name"
                      className="form-control"
                      autoComplete="name"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-email">
                      {t('profile.email')}
                    </label>
                    <input id="p-email" className="form-control" value={profile.email} disabled readOnly />
                    <div className="form-text">{t('profile.emailHint')}</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-phone">
                      {t('profile.phone')}
                    </label>
                    <input
                      id="p-phone"
                      type="tel"
                      className="form-control"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-dept">
                      {t('profile.department')}
                    </label>
                    <select
                      id="p-dept"
                      className="form-select"
                      value={form.department_id}
                      onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                    >
                      <option value="">{t('auth.register.selectDepartment')}</option>
                      {groupByCollege(departments.data ?? []).map(([college, list]) => (
                        <optgroup label={college} key={college}>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-id">
                      {isStudent ? t('profile.matric') : t('profile.staffId')}
                    </label>
                    <input
                      id="p-id"
                      className="form-control"
                      value={form.id_number}
                      onChange={(e) => setForm({ ...form, id_number: e.target.value })}
                    />
                  </div>
                </div>
                <div className="text-end mt-4">
                  <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                    {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                    {saving ? t('common.saving') : t('common.saveChanges')}
                  </button>
                </div>
              </div>
            </form>

            <form className="surface" onSubmit={(e) => void savePassword(e)} noValidate>
              <div className="form-section">
                <div className="form-section-title">
                  <span className="icon-tile gold">
                    <i className="bi bi-shield-lock" aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{t('profile.security')}</h2>
                    <p>{t('auth.register.passwordHint')}</p>
                  </div>
                </div>
                {passwordError && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    {passwordError}
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-new">
                      {t('profile.newPassword')}
                    </label>
                    <PasswordInput
                      id="p-new"
                      value={password.next}
                      onChange={(v) => setPassword({ ...password, next: v })}
                      autoComplete="new-password"
                    />
                    <PasswordMeter password={password.next} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="p-confirm">
                      {t('profile.confirmPassword')}
                    </label>
                    <PasswordInput
                      id="p-confirm"
                      value={password.confirm}
                      onChange={(v) => setPassword({ ...password, confirm: v })}
                      autoComplete="new-password"
                    />
                  </div>
                </div>
                <div className="text-end mt-4">
                  <button type="submit" className="btn btn-navy px-4" disabled={changing || !password.next}>
                    {changing && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
                    {t('profile.changePassword')}
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="col-lg-4">
            <div className="sticky-aside d-grid gap-4">
              <div className="surface p-4">
                <div className="small-caps text-secondary mb-3">{t('profile.summary.title')}</div>
                <div className="d-grid gap-3">
                  {stats.map((s) => (
                    <div className="d-flex align-items-center gap-3" key={s.label}>
                      <span className={`icon-tile ${s.tone}`}>
                        <i className={`bi ${s.icon}`} aria-hidden="true" />
                      </span>
                      <span className="flex-grow-1 text-secondary">{s.label}</span>
                      <span className="stat-value fs-3">{s.value === undefined ? '—' : f.number(s.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface p-4">
                <label className="form-label" htmlFor="p-lang">
                  <i className="bi bi-translate me-2" aria-hidden="true" />
                  {t('profile.language')}
                </label>
                <select
                  id="p-lang"
                  className="form-select"
                  value={i18n.language}
                  onChange={(e) => {
                    if (isLanguageCode(e.target.value)) void saveLanguage(e.target.value);
                  }}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native} — {lang.english}
                    </option>
                  ))}
                </select>
                <div className="form-text">{t('profile.languageHint')}</div>
              </div>

              {profile.department && (
                <div className="surface p-4">
                  <div className="small-caps text-secondary mb-2">{t('profile.department')}</div>
                  <div className="fw-semibold">{profile.department.name}</div>
                  <div className="small text-secondary">{profile.department.college}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
