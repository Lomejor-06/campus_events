import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { EMAIL_PATTERN, sendPasswordReset } from '../../services/auth';
import { AuthShell } from '../../components/auth/AuthShell';
import { EmptyState } from '../../components/ui/States';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useDocumentTitle(t('auth.forgot.title'));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError(t('auth.validation.email'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      {sent ? (
        <div className="surface">
          <EmptyState
            icon="bi-envelope-paper"
            title={t('auth.forgot.sent.title')}
            text={t('auth.forgot.sent.text', { email: email.trim() })}
            action={
              <Link to="/login" className="btn btn-primary">
                {t('auth.forgot.back')}
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <h1 className="mb-1">{t('auth.forgot.title')}</h1>
          <p className="text-secondary mb-4">{t('auth.forgot.lead')}</p>
          {error && (
            <div className="alert alert-danger d-flex gap-2" role="alert">
              <i className="bi bi-exclamation-circle" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <form className="surface p-4 p-md-5" onSubmit={(e) => void submit(e)} noValidate>
            <label className="form-label" htmlFor="forgot-email">
              {t('auth.login.email')}
            </label>
            <input
              id="forgot-email"
              type="email"
              className="form-control form-control-lg"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              required
            />
            <button type="submit" className="btn btn-primary btn-lg w-100 mt-4" disabled={busy}>
              {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {t('auth.forgot.submit')}
            </button>
            <p className="text-center mt-4 mb-0">
              <Link to="/login">
                <i className="bi bi-arrow-left me-1" aria-hidden="true" />
                {t('auth.forgot.back')}
              </Link>
            </p>
          </form>
        </>
      )}
    </AuthShell>
  );
}
