import { useEffect, useState } from 'react';
import { ArrowUpRight, Building2, Clock3, ExternalLink, LogOut, MapPin, Save } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApiRequest } from './adminApi.js';
import { useAdminAuth } from './AdminAuth.jsx';
import './admin.css';

const blankProfile = {
  companyName: '',
  description: '',
  phone: '',
  email: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
  googleMapsEmbedUrl: '',
};

const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const blankHours = weekdayNames.map((day, weekday) => ({
  weekday,
  day,
  isClosed: null,
  opensAt: '',
  closesAt: '',
}));

function updatePublicProfileSignal() {
  try {
    localStorage.setItem('sit-company-profile-updated', String(Date.now()));
  } catch {
    // The public pages also fetch the current profile when opened or refreshed.
  }
}

function Field({ name, label, value, onChange, error, multiline = false, fullWidth = false, hint = '', ...inputProps }) {
  const id = `admin-${name}`;
  const FieldTag = multiline ? 'textarea' : 'input';
  return (
    <label className={`admin-field${fullWidth ? ' admin-field-full' : ''}`} htmlFor={id}>
      <span>{label}</span>
      <FieldTag
        {...inputProps}
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
      {error && <span className="admin-field-error" id={`${id}-error`}>{error}</span>}
      {!error && hint && <span className="admin-field-hint" id={`${id}-hint`}>{hint}</span>}
    </label>
  );
}

function getProfileErrors(error) {
  return Object.fromEntries((error.fields ?? []).map(({ field, message }) => [field, message]));
}

function validateBusinessHours(hours) {
  const errors = {};
  for (const day of hours) {
    if (day.isClosed === null) {
      errors[day.weekday] = 'Choose whether this day is open or closed.';
    } else if (!day.isClosed && (!day.opensAt || !day.closesAt)) {
      errors[day.weekday] = 'Add both opening and closing times.';
    } else if (!day.isClosed && day.opensAt >= day.closesAt) {
      errors[day.weekday] = 'Closing time must be later than opening time.';
    }
  }
  return errors;
}

function AdminHeader({ onLogout, loggingOut, adminName }) {
  return (
    <header className="admin-topbar">
      <div className="admin-topbar-inner">
        <Link className="admin-brand" to="/admin" aria-label="Smart Ideal Technologies admin dashboard">
          <span className="admin-brand-mark" aria-hidden="true"><span /><span /><span /><span /></span>
          <span><strong>Smart Ideal Technologies</strong><small>ADMINISTRATION</small></span>
        </Link>
        <div className="admin-topbar-actions">
          <span className="admin-account-name">Signed in as <strong>{adminName}</strong></span>
          <Link className="admin-public-link" to="/" target="_blank" rel="noreferrer">
            Public site <ExternalLink size={14} aria-hidden="true" />
          </Link>
          <button className="admin-button admin-button-quiet" type="button" onClick={onLogout} disabled={loggingOut}>
            <LogOut size={16} aria-hidden="true" /> {loggingOut ? 'Signing out…' : 'Log out'}
          </button>
        </div>
      </div>
    </header>
  );
}

export default function AdminDashboard() {
  const auth = useAdminAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(blankProfile);
  const [hours, setHours] = useState(blankHours);
  const [loading, setLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [hoursSaving, setHoursSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [hoursErrors, setHoursErrors] = useState({});
  const [notice, setNotice] = useState({ type: '', message: '' });

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApiRequest('/api/admin/company-profile'),
      adminApiRequest('/api/admin/business-hours'),
    ]).then(([profileResult, hoursResult]) => {
      if (!active) return;
      setProfile({ ...blankProfile, ...profileResult.profile });
      setHours(hoursResult.businessHours);
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setNotice({ type: 'error', message: error.message || 'Company information could not be loaded.' });
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [navigate]);

  function updateProfile(event) {
    setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
    setProfileErrors((current) => ({ ...current, [event.target.name]: '' }));
    setNotice({ type: '', message: '' });
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (profileSaving) return;
    setProfileSaving(true);
    setProfileErrors({});
    setNotice({ type: '', message: '' });
    try {
      const result = await adminApiRequest('/api/admin/company-profile', {
        method: 'PUT',
        csrfToken: auth.csrfToken,
        body: profile,
      });
      setProfile({ ...blankProfile, ...result.profile });
      setNotice({ type: 'success', message: result.message || 'Company profile saved.' });
      updatePublicProfileSignal();
    } catch (error) {
      setProfileErrors(getProfileErrors(error));
      setNotice({ type: 'error', message: error.message || 'The company profile could not be saved.' });
      if (error.status === 401) navigate('/admin/login', { replace: true });
    } finally {
      setProfileSaving(false);
    }
  }

  function chooseDayStatus(weekday, isClosed) {
    setHours((current) => current.map((day) => day.weekday === weekday
      ? { ...day, isClosed, ...(isClosed ? { opensAt: '', closesAt: '' } : {}) }
      : day));
    setHoursErrors((current) => ({ ...current, [weekday]: '' }));
    setNotice({ type: '', message: '' });
  }

  function updateDayTime(weekday, key, value) {
    setHours((current) => current.map((day) => day.weekday === weekday ? { ...day, [key]: value } : day));
    setHoursErrors((current) => ({ ...current, [weekday]: '' }));
    setNotice({ type: '', message: '' });
  }

  async function saveHours(event) {
    event.preventDefault();
    if (hoursSaving) return;
    const validationErrors = validateBusinessHours(hours);
    setHoursErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      setNotice({ type: 'error', message: 'Choose a status and valid times for all seven days.' });
      return;
    }

    setHoursSaving(true);
    setNotice({ type: '', message: '' });
    try {
      const result = await adminApiRequest('/api/admin/business-hours', {
        method: 'PUT',
        csrfToken: auth.csrfToken,
        body: {
          businessHours: hours.map(({ weekday, isClosed, opensAt, closesAt }) => ({
            weekday,
            isClosed,
            opensAt: isClosed ? null : opensAt,
            closesAt: isClosed ? null : closesAt,
          })),
        },
      });
      const refreshed = await adminApiRequest('/api/admin/business-hours');
      setHours(refreshed.businessHours);
      setNotice({ type: 'success', message: result.message || 'Business hours saved.' });
      updatePublicProfileSignal();
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Business hours could not be saved.' });
      if (error.status === 401) navigate('/admin/login', { replace: true });
    } finally {
      setHoursSaving(false);
    }
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await auth.logout();
      navigate('/admin/login', { replace: true });
    } catch (error) {
      if (error.status === 401) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setNotice({ type: 'error', message: error.message || 'You could not be signed out. Please try again.' });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-page">
      <a className="skip-link" href="#admin-main">Skip to dashboard</a>
      <AdminHeader onLogout={logout} loggingOut={loggingOut} adminName={auth.admin?.username || 'Administrator'} />
      <main className="admin-main" id="admin-main">
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">COMPANY SETTINGS</span>
            <h1>Admin dashboard</h1>
            <p>Manage approved company details and the weekly business schedule.</p>
          </div>
          <span className="admin-session-badge"><span /> Secure session</span>
        </div>

        {notice.message && (
          <div className={`admin-notice admin-notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live={notice.type === 'error' ? 'assertive' : 'polite'}>
            {notice.message}
          </div>
        )}

        {loading ? (
          <div className="admin-loading" role="status">Loading company settings…</div>
        ) : (
          <>
            <section className="admin-card" aria-labelledby="admin-profile-title">
              <div className="admin-card-heading">
                <span className="admin-card-icon" aria-hidden="true"><Building2 size={19} /></span>
                <div><h2 id="admin-profile-title">Company profile</h2><p>Only enter details approved by the company.</p></div>
              </div>
              <form className="admin-profile-form" onSubmit={saveProfile} aria-busy={profileSaving}>
                <div className="admin-form-grid">
                  <Field name="companyName" label="Company name *" value={profile.companyName} onChange={updateProfile} error={profileErrors.companyName} autoComplete="organization" maxLength={150} placeholder="Enter the approved company name" required />
                  <Field name="email" label="Email address" value={profile.email} onChange={updateProfile} error={profileErrors.email} type="email" autoComplete="email" maxLength={254} placeholder="Enter the approved company email" />
                  <Field name="phone" label="Phone number" value={profile.phone} onChange={updateProfile} error={profileErrors.phone} type="tel" autoComplete="tel" maxLength={30} placeholder="Enter the approved company phone" />
                  <Field name="addressLine1" label="Address line 1" value={profile.addressLine1} onChange={updateProfile} error={profileErrors.addressLine1} autoComplete="address-line1" maxLength={180} />
                  <Field name="addressLine2" label="Address line 2" value={profile.addressLine2} onChange={updateProfile} error={profileErrors.addressLine2} autoComplete="address-line2" maxLength={180} />
                  <Field name="city" label="City" value={profile.city} onChange={updateProfile} error={profileErrors.city} autoComplete="address-level2" maxLength={100} />
                  <Field name="region" label="State / region" value={profile.region} onChange={updateProfile} error={profileErrors.region} autoComplete="address-level1" maxLength={100} />
                  <Field name="postalCode" label="Postal code" value={profile.postalCode} onChange={updateProfile} error={profileErrors.postalCode} autoComplete="postal-code" maxLength={24} />
                  <Field name="country" label="Country" value={profile.country} onChange={updateProfile} error={profileErrors.country} autoComplete="country-name" maxLength={100} />
                  <Field name="googleMapsEmbedUrl" label="Google Maps embed URL" value={profile.googleMapsEmbedUrl} onChange={updateProfile} error={profileErrors.googleMapsEmbedUrl} type="url" placeholder="Paste a verified Google Maps embed URL" hint="Use a verified HTTPS Google Maps embed URL." fullWidth maxLength={2048} />
                  <Field name="description" label="Company description" value={profile.description} onChange={updateProfile} error={profileErrors.description} multiline rows={5} placeholder="Enter an approved company description" fullWidth maxLength={4000} hint="This approved description can appear on the public website." />
                </div>
                <div className="admin-form-footer">
                  <span>Fields marked * are required.</span>
                  <button className="admin-button admin-button-primary" type="submit" disabled={profileSaving}>
                    <Save size={16} aria-hidden="true" /> {profileSaving ? 'Saving…' : 'Save company profile'}
                  </button>
                </div>
              </form>
            </section>

            <section className="admin-card" aria-labelledby="admin-hours-title">
              <div className="admin-card-heading">
                <span className="admin-card-icon" aria-hidden="true"><Clock3 size={19} /></span>
                <div><h2 id="admin-hours-title">Business hours</h2><p>Set the confirmed open or closed status for every day.</p></div>
              </div>
              <form onSubmit={saveHours} aria-busy={hoursSaving}>
                <div className="admin-hours-list">
                  {hours.map((day) => (
                    <fieldset className="admin-hours-row" key={day.weekday} aria-describedby={hoursErrors[day.weekday] ? `hours-${day.weekday}-error` : undefined}>
                      <legend>{day.day}</legend>
                      <div className="admin-hours-toggle" role="group" aria-label={`${day.day} status`}>
                        <button type="button" className={day.isClosed === false ? 'is-selected' : ''} aria-pressed={day.isClosed === false} onClick={() => chooseDayStatus(day.weekday, false)}>Open</button>
                        <button type="button" className={day.isClosed === true ? 'is-selected' : ''} aria-pressed={day.isClosed === true} onClick={() => chooseDayStatus(day.weekday, true)}>Closed</button>
                      </div>
                      {day.isClosed === false ? (
                        <div className="admin-time-fields">
                          <label htmlFor={`hours-${day.weekday}-opens`}>Opens</label>
                          <input id={`hours-${day.weekday}-opens`} type="time" value={day.opensAt} onChange={(event) => updateDayTime(day.weekday, 'opensAt', event.target.value)} required />
                          <label htmlFor={`hours-${day.weekday}-closes`}>Closes</label>
                          <input id={`hours-${day.weekday}-closes`} type="time" value={day.closesAt} onChange={(event) => updateDayTime(day.weekday, 'closesAt', event.target.value)} required />
                        </div>
                      ) : (
                        <span className="admin-hours-summary">{day.isClosed === true ? 'Closed' : 'Choose a status'}</span>
                      )}
                      {hoursErrors[day.weekday] && <span className="admin-field-error admin-hours-error" id={`hours-${day.weekday}-error`}>{hoursErrors[day.weekday]}</span>}
                    </fieldset>
                  ))}
                </div>
                <div className="admin-form-footer">
                  <span>All seven days must be confirmed before saving.</span>
                  <button className="admin-button admin-button-primary" type="submit" disabled={hoursSaving}>
                    <Save size={16} aria-hidden="true" /> {hoursSaving ? 'Saving…' : 'Save business hours'}
                  </button>
                </div>
              </form>
            </section>

            <p className="admin-public-note"><MapPin size={15} aria-hidden="true" /> Saved public details are served from the profile API. <ArrowUpRight size={14} aria-hidden="true" /></p>
          </>
        )}
      </main>
      <footer className="admin-footer"><span>Smart Ideal Technologies administration</span><Link to="/">Return to public site <ArrowUpRight size={14} aria-hidden="true" /></Link></footer>
    </div>
  );
}
