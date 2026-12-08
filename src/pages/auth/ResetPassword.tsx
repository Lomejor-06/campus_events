import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { changePassword } from '../../services/auth';
import { AuthShell } from '../../components/auth/AuthShell';
import { PasswordInput, PasswordMeter } from '../../components/auth/PasswordInput';
import { EmptyState, PageLoader } from '../../components/ui/States';

/** Opened from the password-reset email; Supabase signs the user in from the link. */
export default function ResetPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { session, loading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(t('auth.reset.title'));

  if (loading) return <PageLoader />;

  if (!session) {
    return (
      <AuthShell>
        <div className="surface">
          <EmptyState
            icon="bi-link-45deg"
            title={t('auth.reset.invalid.title')}
            text={t('auth.reset.invalid.text')}
            action={
              <Link to="/forgot-password" className="btn btn-primary">
                {t('auth.reset.requestNew')}
              </Link>
            }
          />
        </div>
      </AuthShell>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError(t('auth.validation.passwordLength'));
    if (password !== confirm) return setError(t('auth.validation.passwordMatch'));
    setBusy(true);
    setError(null);
    try {
      await changePassword(password);
      toast.success(t('auth.reset.done'));
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="mb-1">{t('auth.reset.title')}</h1>
      <p className="text-secondary mb-4">{t('auth.reset.lead')}</p>
      {error && (
        <div className="alert alert-danger d-flex gap-2" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      <form className="surface p-4 p-md-5" onSubmit={(e) => void submit(e)} noValidate>
        <label className="form-label" htmlFor="reset-password">
          {t('profile.newPassword')}
        </label>
        <PasswordInput id="reset-password" value={password} onChange={setPassword} autoComplete="new-password" large />
        <PasswordMeter password={password} />
        <label className="form-label mt-3" htmlFor="reset-confirm">
          {t('profile.confirmPassword')}
        </label>
        <PasswordInput id="reset-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" large />
        <button type="submit" className="btn btn-primary btn-lg w-100 mt-4" disabled={busy}>
          {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
          {t('auth.reset.submit')}
        </button>
      </form>
    </AuthShell>
  );
}
