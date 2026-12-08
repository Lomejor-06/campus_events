import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { currentLanguage } from '../../i18n';
import { LANGUAGES, isLanguageCode } from '../../i18n/languages';
import { firstName } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { safeNext } from '../../lib/routing';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { EMAIL_PATTERN, signOut, signUp } from '../../services/auth';
import { getDepartments, groupByCollege } from '../../services/reference';
import { AuthShell } from '../../components/auth/AuthShell';
import { PasswordInput, PasswordMeter } from '../../components/auth/PasswordInput';
import { EmptyState } from '../../components/ui/States';
import type { LanguageCode } from '../../types';

type Role = 'student' | 'pending_lecturer';
type Field = 'fullName' | 'email' | 'phone' | 'department' | 'idNumber' | 'password' | 'confirm' | 'agree';

export default function Register() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, loading } = useAuth();
  const departments = useQuery('departments', getDepartments);
  const next = safeNext(params.get('next'));

  const [role, setRole] = useState<Role>(params.get('role') === 'lecturer' ? 'pending_lecturer' : 'student');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: '',
    idNumber: '',
    language: currentLanguage() as LanguageCode,
    password: '',
    confirm: '',
    agree: false,
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | 'checkEmail' | 'pending'>(null);
  useDocumentTitle(t('nav.signUp'));

  if (!loading && user && !busy && !done) return <Navigate to={next} replace />;

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key !== 'language') setErrors((e) => ({ ...e, [key as Field]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (form.fullName.trim().length < 3) e.fullName = t('auth.validation.required');
    if (!EMAIL_PATTERN.test(form.email.trim())) e.email = t('auth.validation.email');
    if (form.phone && !/^[+\d][\d\s-]{6,18}$/.test(form.phone.trim())) e.phone = t('auth.validation.phone');
    if (!form.department) e.department = t('auth.validation.department');
    if (!form.idNumber.trim()) e.idNumber = t('auth.validation.required');
    if (form.password.length < 8) e.password = t('auth.validation.passwordLength');
    if (form.confirm !== form.password) e.confirm = t('auth.validation.passwordMatch');
    if (!form.agree) e.agree = t('auth.validation.agree');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      const result = await signUp({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
        role,
        departmentId: Number(form.department),
        matricNumber: role === 'student' ? form.idNumber : undefined,
        staffId: role === 'pending_lecturer' ? form.idNumber : undefined,
        phone: form.phone,
        preferredLanguage: form.language,
      });
      if (role === 'pending_lecturer') {
        if (result.session) await signOut();
        setDone(result.session ? 'pending' : 'checkEmail');
      } else if (result.session) {
        toast.success(t('auth.register.welcome', { name: firstName(form.fullName) }));
        navigate(next, { replace: true });
      } else {
        setDone('checkEmail');
      }
    } catch (err) {
      setServerError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthShell>
        <div className="surface">
          <EmptyState
            icon={done === 'pending' ? 'bi-hourglass-split' : 'bi-envelope-check'}
            title={done === 'pending' ? t('auth.register.pending.title') : t('auth.register.checkEmail.title')}
            text={
              <>
                {done === 'checkEmail' && t('auth.register.checkEmail.text', { email: form.email.trim() })}
                {role === 'pending_lecturer' && (
                  <span className="d-block mt-2">{t('auth.register.pending.text')}</span>
                )}
              </>
            }
            action={
              <Link to="/" className="btn btn-primary">
                {t('common.goHome')}
              </Link>
            }
          />
        </div>
      </AuthShell>
    );
  }

  const field = (name: Field) => ({
    className: `form-control${errors[name] ? ' is-invalid' : ''}`,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const feedback = (name: Field) =>
    errors[name] ? (
      <div className="invalid-feedback d-block" id={`${name}-error`}>
        {errors[name]}
      </div>
    ) : null;

  return (
    <AuthShell wide>
      <div className="eyebrow mb-2">{t('meta.appName')}</div>
      <h1 className="mb-1">{t('auth.register.title')}</h1>
      <p className="text-secondary mb-4">{t('auth.register.lead')}</p>

      {serverError && (
        <div className="alert alert-danger d-flex gap-2" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form className="surface" onSubmit={(e) => void submit(e)} noValidate>
        <div className="form-section">
          <fieldset>
            <legend className="form-label mb-3">{t('auth.register.roleQuestion')}</legend>
            <div className="row g-3">
              {(['student', 'pending_lecturer'] as const).map((value) => {
                const key = value === 'student' ? 'student' : 'lecturer';
                return (
                  <div className="col-sm-6" key={value}>
                    <label className={`choice-card position-relative${role === value ? ' selected' : ''}`}>
                      <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
                      <span className={`icon-tile ${value === 'student' ? '' : 'gold'}`}>
                        <i className={`bi ${value === 'student' ? 'bi-mortarboard' : 'bi-person-workspace'}`} aria-hidden="true" />
                      </span>
                      <span>
                        <span className="choice-title d-block">{t(`auth.register.${key}.title`)}</span>
                        <span className="choice-text d-block">{t(`auth.register.${key}.text`)}</span>
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="form-section">
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="reg-name">
                {t('auth.register.fullName')}
              </label>
              <input
                id="reg-name"
                autoComplete="name"
                placeholder={t('auth.register.fullNamePlaceholder')}
                value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)}
                {...field('fullName')}
              />
              {feedback('fullName')}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-email">
                {t('auth.register.email')}
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                {...field('email')}
              />
              {feedback('email')}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-phone">
                {t('auth.register.phone')} <span className="text-secondary fw-normal small">({t('common.optional')})</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+234 …"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                {...field('phone')}
              />
              {feedback('phone')}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-dept">
                {t('auth.register.department')}
              </label>
              <select
                id="reg-dept"
                className={`form-select${errors.department ? ' is-invalid' : ''}`}
                value={form.department}
                onChange={(e) => set('department', e.target.value)}
                aria-invalid={errors.department ? true : undefined}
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
              {feedback('department')}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-id">
                {role === 'student' ? t('auth.register.matric') : t('auth.register.staffId')}
              </label>
              <input
                id="reg-id"
                placeholder={role === 'student' ? t('auth.register.matricPlaceholder') : t('auth.register.staffIdPlaceholder')}
                value={form.idNumber}
                onChange={(e) => set('idNumber', e.target.value)}
                {...field('idNumber')}
              />
              {feedback('idNumber')}
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="reg-lang">
                {t('auth.register.language')}
              </label>
              <select
                id="reg-lang"
                className="form-select"
                value={form.language}
                onChange={(e) => isLanguageCode(e.target.value) && set('language', e.target.value)}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.native} — {lang.english}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-password">
                {t('auth.register.password')}
              </label>
              <PasswordInput
                id="reg-password"
                value={form.password}
                onChange={(v) => set('password', v)}
                autoComplete="new-password"
                invalid={!!errors.password}
                describedBy="reg-password-hint"
              />
              <PasswordMeter password={form.password} />
              {feedback('password')}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="reg-confirm">
                {t('auth.register.confirmPassword')}
              </label>
              <PasswordInput
                id="reg-confirm"
                value={form.confirm}
                onChange={(v) => set('confirm', v)}
                autoComplete="new-password"
                invalid={!!errors.confirm}
              />
              {feedback('confirm')}
            </div>
            <div className="col-12">
              <div className="form-text" id="reg-password-hint">
                {t('auth.register.passwordHint')}
              </div>
            </div>
            <div className="col-12">
              <div className="form-check">
                <input
                  className={`form-check-input${errors.agree ? ' is-invalid' : ''}`}
                  type="checkbox"
                  id="reg-agree"
                  checked={form.agree}
                  onChange={(e) => set('agree', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="reg-agree">
                  {t('auth.register.agree')}{' '}
                  <Link to="/terms" target="_blank" className="small">
                    {t('auth.register.readTerms')}
                  </Link>
                </label>
                {feedback('agree')}
              </div>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-lg w-100 mt-4" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            {busy ? t('auth.register.submitting') : t('auth.register.submit')}
          </button>
          <p className="text-center text-secondary mt-4 mb-0">
            {t('auth.register.haveAccount')}{' '}
            <Link to="/login" className="fw-semibold">
              {t('auth.register.signIn')}
            </Link>
          </p>
        </div>
      </form>
    </AuthShell>
  );
}
