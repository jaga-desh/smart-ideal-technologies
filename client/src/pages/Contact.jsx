import { useRef, useState } from 'react';
import { ArrowUpRight, Building2, CheckCircle2, Clock3, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useCompanyProfile } from '../context/useCompanyProfile.js';
import { SITE_NAME } from '../seoConfig.js';

const initialForm = { fullName: '', email: '', phone: '', subject: '', message: '' };

function getGoogleMapsEmbedUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const allowedHosts = new Set(['google.com', 'www.google.com', 'maps.google.com']);
    if (url.protocol !== 'https:' || !allowedHosts.has(url.hostname) || !url.pathname.startsWith('/maps/embed')) return '';
    return url.toString();
  } catch {
    return '';
  }
}

const configuredMapEmbedUrl = getGoogleMapsEmbedUrl(import.meta.env.VITE_GOOGLE_MAPS_EMBED_URL?.trim());

function formatBusinessTime(value) {
  const [rawHour, minute] = value.split(':');
  const hour = Number(rawHour);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${minute} ${suffix}`;
}

function validateField(field, rawValue) {
  const value = rawValue.trim();
  if (!value) {
    const labels = { fullName: 'Full name', email: 'Email address', phone: 'Phone number', subject: 'Subject', message: 'Message' };
    return `${labels[field]} is required.`;
  }

  if (field === 'fullName' && value.length < 2) return 'Enter at least 2 characters.';
  if (field === 'email' && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254)) return 'Enter a valid email address.';
  if (field === 'phone') {
    const digits = value.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(value) || digits.length < 7 || digits.length > 15) return 'Enter a valid phone number, including the country code if needed.';
  }
  if (field === 'subject' && value.length > 100) return 'Keep the subject under 100 characters.';
  if (field === 'message' && value.length < 10) return 'Please add at least 10 characters to your message.';
  if (field === 'message' && value.length > 4850) return 'Keep your message under 4,850 characters.';
  return '';
}

function validateForm(values) {
  return Object.keys(values).reduce((errors, field) => {
    const error = validateField(field, values[field]);
    if (error) errors[field] = error;
    return errors;
  }, {});
}

export default function Contact() {
  const { profile, profileConfigured, businessHours } = useCompanyProfile();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ status: 'idle', message: '' });
  const submitLock = useRef(false);
  const mapEmbedUrl = getGoogleMapsEmbedUrl(profile?.googleMapsEmbedUrl)
    || (profileConfigured ? '' : configuredMapEmbedUrl);
  const companyName = profile?.companyName?.trim() || SITE_NAME;
  const address = [profile?.addressLine1, profile?.addressLine2, profile?.city, profile?.region, profile?.postalCode, profile?.country]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ');
  const weeklyHoursComplete = businessHours.length === 7 && businessHours.every((day) => day.isClosed !== null);

  function focusFirstError(field) {
    if (field) window.requestAnimationFrame(() => document.getElementById(`${field}-input`)?.focus());
  }

  function update(event) {
    const { name, value } = event.target;
    const nextForm = { ...form, [name]: value };
    setForm(nextForm);
    if (errors[name]) {
      const error = validateField(name, value);
      setErrors((current) => {
        const next = { ...current };
        if (error) next[name] = error;
        else delete next[name];
        return next;
      });
    }
    if (state.status === 'error' || state.status === 'success') setState({ status: 'idle', message: '' });
  }

  function blur(event) {
    const { name, value } = event.target;
    const error = validateField(name, value);
    setErrors((current) => {
      const next = { ...current };
      if (error) next[name] = error;
      else delete next[name];
      return next;
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current) return;

    const validationErrors = validateForm(form);
    setErrors(validationErrors);
    const firstError = Object.keys(validationErrors)[0];
    if (firstError) {
      setState({ status: 'error', message: 'Please correct the highlighted fields and try again.' });
      focusFirstError(firstError);
      return;
    }

    submitLock.current = true;
    setState({ status: 'sending', message: '' });

    // Keep the existing API/database shape; these fields are preserved in its message column.
    const message = `Subject: ${form.subject.trim()}\nPhone: ${form.phone.trim()}\n\n${form.message.trim()}`;
    const payload = {
      name: form.fullName.trim(),
      email: form.email.trim(),
      company: '',
      service: '',
      message,
    };

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const fieldMap = { name: 'fullName', email: 'email', service: 'subject', message: 'message' };
        const apiErrors = (result.errors || []).reduce((mapped, item) => {
          const field = fieldMap[item.field];
          if (field && item.message) mapped[field] = item.message;
          return mapped;
        }, {});
        setErrors(apiErrors);
        focusFirstError(Object.keys(apiErrors)[0]);
        throw new Error(result.message || 'We couldn’t send your message. Please try again.');
      }

      setForm(initialForm);
      setErrors({});
      setState({ status: 'success', message: result.message || 'Thanks for reaching out. We’ll be in touch soon.' });
    } catch (error) {
      setState({ status: 'error', message: error.message || 'We couldn’t send your message. Please try again.' });
    } finally {
      submitLock.current = false;
    }
  }

  const isSubmitting = state.status === 'sending';

  return (
    <>
      <section className="contact-section" aria-labelledby="contact-page-title">
        <div className="container contact-layout">
          <div className="contact-intro">
            <span className="eyebrow"><span className="eyebrow-line" /> LET&apos;S START WITH A HELLO</span>
            <h1 id="contact-page-title">Good things start with a <em>conversation.</em></h1>
            <p>Tell us what you&apos;re working on and what you need. A few details will help us understand where to begin.</p>

            <section className="contact-info" aria-label="Company contact information">
              <h2>Contact information</h2>
              <div className="contact-details">
              <div className="contact-detail">
  <span aria-hidden="true"><Building2 size={18} /></span>
  <div>
    <small>COMPANY NAME</small>
    <b>{companyName}</b>
  </div>
</div>
                <div className="contact-detail"><span aria-hidden="true"><Mail size={18} /></span><div><small>EMAIL ADDRESS</small>{profile?.email ? <a href={`mailto:${profile.email}`}>{profile.email}</a> : <b>To be confirmed by the company.</b>}</div></div>
                <div className="contact-detail"><span aria-hidden="true"><Phone size={18} /></span><div><small>PHONE NUMBER</small>{profile?.phone ? <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`}>{profile.phone}</a> : <b>To be confirmed by the company.</b>}</div></div>
                <div className="contact-detail"><span aria-hidden="true"><MapPin size={18} /></span><div><small>LOCATION</small><b>{address || 'Address to be confirmed.'}</b></div></div>
              </div>
            </section>

            <section className="contact-hours" aria-label="Business hours">
              <span className="contact-hours-icon" aria-hidden="true"><Clock3 size={18} /></span>
              <div>
                <small>BUSINESS HOURS</small>
                {weeklyHoursComplete ? (
                  <ul className="contact-hours-list">
                    {businessHours.map((day) => (
                      <li key={day.weekday}>
                        <span>{day.day}</span>
                        <span>{day.isClosed ? 'Closed' : `${formatBusinessTime(day.opensAt)} – ${formatBusinessTime(day.closesAt)}`}</span>
                      </li>
                    ))}
                  </ul>
                ) : <b>To be confirmed by the company.</b>}
              </div>
            </section>

            <div className="contact-aside-note"><MessageCircle size={17} aria-hidden="true" /><span>Not sure where to begin? A few words is plenty.</span></div>
          </div>

          <div className="contact-form-card">
            <div className="form-card-heading">
              <div><span className="eyebrow">YOUR NOTE TO US</span><h2>Tell us what&apos;s on your mind.</h2></div>
              <span className="form-step" aria-hidden="true">01 <i /> 01</span>
            </div>
            <form onSubmit={submit} aria-busy={isSubmitting} noValidate>
              <fieldset className="contact-form-fields" disabled={isSubmitting}>
                <legend className="form-legend">Your contact details and message</legend>
                <div className="form-row">
                  <label className="form-field" htmlFor="fullName-input">
                    <span>Full name <i aria-hidden="true">*</i></span>
                    <input id="fullName-input" name="fullName" value={form.fullName} onChange={update} onBlur={blur} autoComplete="name" placeholder="Your full name" minLength="2" maxLength="100" aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'fullName-error' : undefined} required />
                    {errors.fullName && <span className="form-field-error" id="fullName-error">{errors.fullName}</span>}
                  </label>
                  <label className="form-field" htmlFor="email-input">
                    <span>Email address <i aria-hidden="true">*</i></span>
                    <input id="email-input" name="email" type="email" value={form.email} onChange={update} onBlur={blur} autoComplete="email" placeholder="you@example.com" maxLength="254" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} required />
                    {errors.email && <span className="form-field-error" id="email-error">{errors.email}</span>}
                  </label>
                </div>
                <div className="form-row">
                  <label className="form-field" htmlFor="phone-input">
                    <span>Phone number <i aria-hidden="true">*</i></span>
                    <input id="phone-input" name="phone" type="tel" value={form.phone} onChange={update} onBlur={blur} autoComplete="tel" inputMode="tel" placeholder="Country code if needed" maxLength="25" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'phone-error' : undefined} required />
                    {errors.phone && <span className="form-field-error" id="phone-error">{errors.phone}</span>}
                  </label>
                  <label className="form-field" htmlFor="subject-input">
                    <span>Subject <i aria-hidden="true">*</i></span>
                    <input id="subject-input" name="subject" value={form.subject} onChange={update} onBlur={blur} maxLength="100" placeholder="Topic or service" aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? 'subject-error' : undefined} required />
                    {errors.subject && <span className="form-field-error" id="subject-error">{errors.subject}</span>}
                  </label>
                </div>
                <label className="form-field" htmlFor="message-input">
                  <span>Message <i aria-hidden="true">*</i></span>
                  <textarea id="message-input" name="message" value={form.message} onChange={update} onBlur={blur} placeholder="Share a little context so we can understand what you need." minLength="10" maxLength="4850" rows="5" aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'message-error' : undefined} required />
                  {errors.message && <span className="form-field-error" id="message-error">{errors.message}</span>}
                </label>
              </fieldset>

              <div className="form-submit-row">
                <span className="form-privacy">We&apos;ll use your details to respond to your inquiry.</span>
                <button className="button button-dark" type="submit" disabled={isSubmitting}>
                  {isSubmitting && <span className="submit-spinner" aria-hidden="true" />}
                  {isSubmitting ? 'Sending message…' : 'Send your message'}
                  {!isSubmitting && <ArrowUpRight size={16} aria-hidden="true" />}
                </button>
              </div>
              {state.message && <p className={`form-status form-status-${state.status}`} role={state.status === 'error' ? 'alert' : 'status'} aria-live={state.status === 'error' ? 'assertive' : 'polite'} aria-atomic="true">{state.status === 'success' && <CheckCircle2 size={17} aria-hidden="true" />}{state.message}</p>}
            </form>
            <div className="form-bottomline"><span>WE LOOK FORWARD TO HEARING FROM YOU</span><span aria-hidden="true">✳</span></div>
          </div>
        </div>
      </section>

      <section className="contact-map-section" aria-labelledby="contact-map-title">
        <div className="container contact-map-heading">
          <div><span className="eyebrow">LOCATION</span><h2 id="contact-map-title">Find {companyName}.</h2></div>
          <p>{address ? `Visit us at ${address}.` : 'The company address has not yet been confirmed. A map will appear here when a verified Google Maps embed is configured.'}</p>
        </div>
        <div className="container">
          <div className="contact-map-frame">
            {mapEmbedUrl ? (
              <iframe src={mapEmbedUrl} title={`Google Maps location for ${companyName}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            ) : (
              <div className="contact-map-placeholder" role="status">
                <span aria-hidden="true"><MapPin size={24} /></span>
                <h3>Map location to be confirmed</h3>
                <p>Add a verified Google Maps embed URL in the admin dashboard to show the company location.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
