import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { passwordScore } from '../../services/auth';

interface Props {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  large?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

export function PasswordInput({ id, value, onChange, autoComplete, large, invalid, describedBy }: Props) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <div className={`input-group${large ? ' input-group-lg' : ''}${invalid ? ' has-validation' : ''}`}>
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className={`form-control${invalid ? ' is-invalid' : ''}`}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        required
      />
      <button
        type="button"
        className="btn btn-outline-secondary border-start-0"
        style={{ borderColor: 'var(--bs-border-color)' }}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('common.hidePassword') : t('common.showPassword')}
        aria-pressed={visible}
      >
        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
      </button>
    </div>
  );
}

export function PasswordMeter({ password }: { password: string }) {
  const { t } = useTranslation();
  const score = passwordScore(password);
  const labels = ['', t('auth.strength.weak'), t('auth.strength.fair'), t('auth.strength.good'), t('auth.strength.strong')];
  if (!password) return null;
  return (
    <div className="d-flex align-items-center gap-2 mt-2">
      <div className="password-meter flex-grow-1" data-score={score} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <span className="small fw-semibold text-secondary" style={{ minWidth: '3.5rem' }}>
        {labels[score]}
      </span>
    </div>
  );
}
