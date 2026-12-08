import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { setLanguage } from '../../i18n';
import { isLanguageCode } from '../../i18n/languages';
import { firstName } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { isLocalDatabase } from '../../lib/supabase';
import { safeNext } from '../../lib/routing';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { fetchProfile, signIn, signOut } from '../../services/auth';
import { AuthShell } from '../../components/auth/AuthShell';
import { PasswordInput } from '../../components/auth/PasswordInput';

export default function Login() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, loading, blocked, clearBlocked } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get('next'));
  useDocumentTitle(t('nav.signIn'));

  if (!loading && user && !busy) return <Navigate to={next} replace />;

  const blockedMessage = blocked === 'pending' ? t('auth.login.pending') : blocked === 'inactive' ? t('auth.login.inactive') : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    clearBlocked();
    if (!email.trim() || !password) {
      setError(t('auth.validation.required'));
      return;
    }
    setBusy(true);
    try {
      const { user: signedIn } = await signIn(email, password);
      const profile = signedIn ? await fetchProfile(signedIn.id) : null;
      if (profile?.role === 'pending_lecturer' || profile?.is_active === false) {
        await signOut();
        setError(profile.role === 'pending_lecturer' ? t('auth.login.pending') : t('auth.login.inactive'));
        setBusy(false);
        return;
      }
      // Greet the person in their own saved language, not the previous visitor's.
      const language = profile?.preferred_language;
      if (isLanguageCode(language) && language !== i18n.language) await setLanguage(language);
      toast.success(i18n.t('auth.login.welcome', { name: firstName(profile?.full_name) }));
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  };

  const message = error ?? blockedMessage;

  return (
    <AuthShell>
      <div className="eyebrow mb-2">{t('meta.appName')}</div>
      <h1 className="mb-1">{t('auth.login.title')}</h1>
      <p className="text-secondary mb-4">{t('auth.login.lead')}</p>

      {message && (
        <div className="alert alert-danger d-flex gap-2" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <form className="surface p-4 p-md-5" onSubmit={(e) => void submit(e)} noValidate>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-email">
            {t('auth.login.email')}
          </label>
          <input
            id="login-email"
            type="email"
            className="form-control form-control-lg"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="mb-2">
          <div className="d-flex justify-content-between align-items-baseline">
            <label className="form-label" htmlFor="login-password">
              {t('auth.login.password')}
            </label>
            <Link to="/forgot-password" className="small">
              {t('auth.login.forgot')}
            </Link>
          </div>
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" large />
        </div>
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-4" disabled={busy}>
          {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
          {busy ? t('auth.login.submitting') : t('auth.login.submit')}
        </button>
        <p className="text-center text-secondary mt-4 mb-0">
          {t('auth.login.noAccount')}{' '}
          <Link to={`/register${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="fw-semibold">
            {t('auth.login.createAccount')}
          </Link>
        </p>
      </form>

      {isLocalDatabase && (
        <p className="small text-secondary mt-3 mb-0 d-flex gap-2">
          <i className="bi bi-info-circle" aria-hidden="true" />
          <span>{t('auth.login.demoHint')}</span>
        </p>
      )}
    </AuthShell>
  );
}
