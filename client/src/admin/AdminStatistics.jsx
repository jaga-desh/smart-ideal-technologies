import { useEffect, useState } from 'react';
import { BarChart3, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from './AdminLayout.jsx';
import { useAdminAuth } from './AdminAuth.jsx';
import { adminApiRequest } from './adminApi.js';
import './admin.css';

const MAX_STATISTIC = 4294967295;
const fields = [
  { name: 'yearsInOperation', label: 'Years in operation' },
  { name: 'projectsDelivered', label: 'Projects delivered' },
  { name: 'clientsSupported', label: 'Clients supported' },
];
const emptyStatistics = {
  yearsInOperation: '',
  projectsDelivered: '',
  clientsSupported: '',
};

function validateStatistics(values) {
  return Object.fromEntries(fields.flatMap(({ name, label }) => {
    const value = values[name].trim();
    if (!value) return [[name, `${label} is required.`]];
    if (!/^\d+$/u.test(value)) return [[name, 'Enter a non-negative whole number.']];
    if (!Number.isSafeInteger(Number(value)) || Number(value) > MAX_STATISTIC) {
      return [[name, `Enter a whole number no greater than ${MAX_STATISTIC}.`]];
    }
    return [];
  }));
}

function statisticsFromResponse(statistics = {}) {
  return Object.fromEntries(fields.map(({ name }) => [
    name,
    statistics[name] == null ? '' : String(statistics[name]),
  ]));
}

export default function AdminStatistics() {
  const auth = useAdminAuth();
  const navigate = useNavigate();
  const [statistics, setStatistics] = useState(emptyStatistics);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState({ type: '', message: '' });

  useEffect(() => {
    let active = true;
    adminApiRequest('/api/admin/homepage-statistics')
      .then((result) => {
        if (active) setStatistics(statisticsFromResponse(result.statistics));
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setNotice({ type: 'error', message: error.message || 'Homepage statistics could not be loaded.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [navigate]);

  function update(event) {
    setStatistics((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setNotice({ type: '', message: '' });
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const validationErrors = validateStatistics(statistics);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      setNotice({ type: 'error', message: 'Enter a non-negative whole number in each field.' });
      return;
    }

    setSaving(true);
    setNotice({ type: '', message: '' });
    try {
      const payload = Object.fromEntries(fields.map(({ name }) => [name, Number(statistics[name])]));
      const result = await adminApiRequest('/api/admin/homepage-statistics', {
        method: 'PUT',
        csrfToken: auth.csrfToken,
        body: payload,
      });
      setStatistics(statisticsFromResponse(result.statistics));
      setNotice({ type: 'success', message: result.message || 'Homepage statistics saved.' });
    } catch (error) {
      if (error.status === 401) {
        navigate('/admin/login', { replace: true });
        return;
      }
      const fieldErrors = Object.fromEntries((error.fields ?? []).map(({ field, message }) => [field, message]));
      setErrors(fieldErrors);
      setNotice({ type: 'error', message: error.message || 'Homepage statistics could not be saved.' });
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await auth.logout();
      navigate('/admin/login', { replace: true });
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'You could not be signed out. Please try again.' });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <AdminLayout active="statistics" adminName={auth.admin?.username || 'Administrator'} onLogout={logout} loggingOut={loggingOut}>
      <main className="admin-main" id="admin-main">
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">HOMEPAGE CONTENT</span>
            <h1>Homepage Statistics</h1>
            <p>Manage the figures displayed on the public Home page.</p>
          </div>
          <span className="admin-session-badge"><span /> Administrator only</span>
        </div>

        {notice.message && (
          <div className={`admin-notice admin-notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live={notice.type === 'error' ? 'assertive' : 'polite'}>
            {notice.message}
          </div>
        )}

        <section className="admin-card" aria-labelledby="homepage-statistics-title">
          <div className="admin-card-heading">
            <span className="admin-card-icon" aria-hidden="true"><BarChart3 size={19} /></span>
            <div><h2 id="homepage-statistics-title">Company figures</h2><p>Only enter figures approved by the company. Saved values appear on the public Home page.</p></div>
          </div>

          {loading ? (
            <div className="admin-loading statistics-loading" role="status">Loading homepage statistics…</div>
          ) : (
            <form className="statistics-form" onSubmit={save} aria-busy={saving}>
              <div className="admin-form-grid statistics-fields">
                {fields.map(({ name, label }) => {
                  const id = `homepage-stat-${name}`;
                  const errorId = `${id}-error`;
                  return (
                    <label className="admin-field" htmlFor={id} key={name}>
                      <span>{label} *</span>
                      <input
                        id={id}
                        name={name}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max={MAX_STATISTIC}
                        step="1"
                        value={statistics[name]}
                        onChange={update}
                        aria-invalid={Boolean(errors[name])}
                        aria-describedby={errors[name] ? errorId : undefined}
                        required
                        disabled={saving}
                      />
                      {errors[name] && <span className="admin-field-error" id={errorId}>{errors[name]}</span>}
                    </label>
                  );
                })}
              </div>
              <div className="admin-form-footer">
                <span>All three values must be non-negative whole numbers.</span>
                <button className="admin-button admin-button-primary" type="submit" disabled={saving}>
                  <Save size={16} aria-hidden="true" /> {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </AdminLayout>
  );
}
