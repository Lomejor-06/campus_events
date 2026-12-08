import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../contexts/toast';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { broadcast, type BroadcastAudience } from '../../services/admin';
import { getDepartments, groupByCollege } from '../../services/reference';
import { AdminHeading } from './AdminShell';

const AUDIENCES: { value: BroadcastAudience; icon: string }[] = [
  { value: 'all', icon: 'bi-globe2' },
  { value: 'students', icon: 'bi-mortarboard' },
  { value: 'staff', icon: 'bi-person-workspace' },
  { value: 'department', icon: 'bi-buildings' },
];

export default function AdminBroadcast() {
  const { t } = useTranslation();
  const toast = useToast();
  const departments = useQuery('departments', getDepartments);
  const [audience, setAudience] = useState<BroadcastAudience>('all');
  const [departmentId, setDepartmentId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  useDocumentTitle(t('admin.nav.broadcast'));

  const ready = title.trim() && message.trim() && (audience !== 'department' || departmentId);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSending(true);
    try {
      const count = await broadcast(title.trim(), message.trim(), audience, departmentId ? Number(departmentId) : null);
      toast.success(t('admin.broadcast.sent', { count }));
      setTitle('');
      setMessage('');
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <AdminHeading title={t('admin.nav.broadcast')} lead={t('admin.broadcast.lead')} />
      <div className="row g-4">
        <div className="col-lg-7">
          <form className="surface" onSubmit={(e) => void submit(e)}>
            <div className="form-section">
              <fieldset>
                <legend className="form-label">{t('admin.broadcast.audience')}</legend>
                <div className="row g-2">
                  {AUDIENCES.map((a) => (
                    <div className="col-sm-6" key={a.value}>
                      <label className={`choice-card position-relative py-3${audience === a.value ? ' selected' : ''}`}>
                        <input type="radio" name="audience" value={a.value} checked={audience === a.value} onChange={() => setAudience(a.value)} />
                        <span className="icon-tile" style={{ width: '2.25rem', height: '2.25rem', fontSize: '1rem' }}>
                          <i className={`bi ${a.icon}`} aria-hidden="true" />
                        </span>
                        <span className="choice-title align-self-center">{t(`admin.broadcast.audiences.${a.value}`)}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>
              {audience === 'department' && (
                <div className="mt-3">
                  <label className="form-label" htmlFor="bc-dept">
                    {t('admin.broadcast.department')}
                  </label>
                  <select id="bc-dept" className="form-select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
                    <option value="">{t('auth.register.selectDepartment')}</option>
                    {groupByCollege(departments.data ?? []).map(([college, list]) => (
                      <optgroup key={college} label={college}>
                        {list.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="form-section">
              <div className="mb-3">
                <label className="form-label" htmlFor="bc-title">
                  {t('admin.broadcast.subject')}
                </label>
                <input
                  id="bc-title"
                  className="form-control"
                  maxLength={120}
                  placeholder={t('admin.broadcast.subjectPlaceholder')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label" htmlFor="bc-message">
                  {t('admin.broadcast.message')}
                </label>
                <textarea
                  id="bc-message"
                  className="form-control"
                  rows={6}
                  maxLength={2000}
                  placeholder={t('admin.broadcast.messagePlaceholder')}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
                <div className="form-text text-end">{message.length}/2000</div>
              </div>
              <button type="submit" className="btn btn-gold btn-lg w-100 mt-3" disabled={!ready || sending}>
                {sending ? <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" /> : <i className="bi bi-send me-2" aria-hidden="true" />}
                {sending ? t('admin.broadcast.sending') : t('admin.broadcast.send')}
              </button>
            </div>
          </form>
        </div>
        <div className="col-lg-5">
          <div className="sticky-aside">
            <div className="small-caps text-secondary mb-2">{t('admin.broadcast.preview')}</div>
            <div className="surface overflow-hidden">
              <div className="notif-item unread">
                <span className="icon-tile navy">
                  <i className="bi bi-broadcast" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="fw-bold">{title.trim() || t('admin.broadcast.subject')}</div>
                  <div className="small text-secondary mt-1" style={{ whiteSpace: 'pre-line' }}>
                    {message.trim() || t('admin.broadcast.messagePlaceholder')}
                  </div>
                  <div className="small text-secondary mt-2">
                    <i className="bi bi-clock me-1" aria-hidden="true" />
                    {t('dates.justNow')}
                  </div>
                </div>
              </div>
            </div>
            <div className="alert alert-light border small d-flex gap-2 mt-3">
              <i className="bi bi-translate text-primary" aria-hidden="true" />
              <span>{t('admin.broadcast.tip')}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
