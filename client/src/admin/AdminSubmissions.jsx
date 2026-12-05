import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Mail,
  Phone,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { adminApiRequest } from './adminApi.js';
import AdminLayout from './AdminLayout.jsx';
import { useAdminAuth } from './AdminAuth.jsx';
import './admin.css';

const PAGE_SIZE = 25;
const emptyFilters = { q: '', from: '', to: '' };

function formatSubmissionDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function toDateTimeAttribute(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function buildListPath(page, filters) {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  params.set('page', String(page));
  return `/api/admin/contact-submissions?${params.toString()}`;
}

export default function AdminSubmissions() {
  const auth = useAdminAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [selected, setSelected] = useState(null);
  const detailRef = useRef(null);
  const [notice, setNotice] = useState({ type: '', message: '' });

  async function loadSubmissions(page = 1, nextFilters = appliedFilters) {
    setLoading(true);
    setNotice((current) => current.type === 'success' ? current : { type: '', message: '' });
    try {
      const result = await adminApiRequest(buildListPath(page, nextFilters));
      setSubmissions(result.submissions);
      setPagination(result.pagination);
      setSelected(null);
    } catch (error) {
      if (error.status === 401) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setNotice({ type: 'error', message: error.message || 'Submissions could not be loaded.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubmissions(1, emptyFilters);
    // Load once on entry; subsequent loads are driven by explicit controls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function applyFilters(event) {
    event.preventDefault();
    const next = { ...filters };
    setAppliedFilters(next);
    setNotice({ type: '', message: '' });
    loadSubmissions(1, next);
  }

  function clearFilters() {
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setNotice({ type: '', message: '' });
    loadSubmissions(1, emptyFilters);
  }

  async function deleteSubmission(submission) {
    const confirmed = window.confirm(`Delete the submission from ${submission.name}? This cannot be undone.`);
    if (!confirmed || deletingId) return;
    setDeletingId(submission.id);
    setNotice({ type: '', message: '' });
    try {
      const result = await adminApiRequest(`/api/admin/contact-submissions/${encodeURIComponent(submission.id)}`, {
        method: 'DELETE',
        csrfToken: auth.csrfToken,
      });
      const nextTotal = Math.max(0, pagination.total - 1);
      const nextPageCount = Math.ceil(nextTotal / pagination.pageSize);
      const nextPage = pagination.page > 1 && submissions.length === 1 ? pagination.page - 1 : pagination.page;
      setNotice({ type: 'success', message: result.message || 'Submission deleted.' });
      if (selected?.id === submission.id) setSelected(null);
      if (nextPage !== pagination.page) {
        await loadSubmissions(nextPage, appliedFilters);
        setNotice({ type: 'success', message: result.message || 'Submission deleted.' });
      } else {
        setSubmissions((current) => current.filter((item) => item.id !== submission.id));
        setPagination((current) => ({
          ...current,
          total: nextTotal,
          totalPages: nextPageCount,
        }));
      }
    } catch (error) {
      if (error.status === 401) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setNotice({ type: 'error', message: error.message || 'The submission could not be deleted.' });
    } finally {
      setDeletingId('');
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

  const totalPages = pagination.totalPages;

  return (
    <AdminLayout active="submissions" adminName={auth.admin?.username || 'Administrator'} onLogout={logout} loggingOut={loggingOut}>
      <main className="admin-main" id="admin-main">
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">CUSTOMER ENQUIRIES</span>
            <h1>Form submissions</h1>
            <p>Search and review messages submitted through the public contact form.</p>
          </div>
          <span className="admin-session-badge"><span /> Administrator only</span>
        </div>

        {notice.message && (
          <div className={`admin-notice admin-notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live={notice.type === 'error' ? 'assertive' : 'polite'}>
            {notice.message}
          </div>
        )}

        <section className="admin-card submission-filters" aria-labelledby="submission-filter-title">
          <div className="admin-card-heading">
            <span className="admin-card-icon" aria-hidden="true"><Search size={19} /></span>
            <div><h2 id="submission-filter-title">Find a submission</h2><p>Search customer details and message text, or filter by submission date.</p></div>
          </div>
          <form className="submission-filter-form" onSubmit={applyFilters}>
            <label className="admin-field submission-search-field" htmlFor="submission-search">
              <span>Search</span>
              <input id="submission-search" name="q" value={filters.q} onChange={updateFilter} maxLength={100} placeholder="Name, email, phone, subject or message" />
            </label>
            <label className="admin-field" htmlFor="submission-from">
              <span>From date</span>
              <input id="submission-from" name="from" type="date" value={filters.from} onChange={updateFilter} />
            </label>
            <label className="admin-field" htmlFor="submission-to">
              <span>To date</span>
              <input id="submission-to" name="to" type="date" value={filters.to} onChange={updateFilter} />
            </label>
            <div className="submission-filter-actions">
              <button className="admin-button admin-button-primary" type="submit" disabled={loading}><Search size={15} aria-hidden="true" /> Search</button>
              <button className="admin-button admin-button-quiet" type="button" onClick={clearFilters} disabled={loading}>Clear filters</button>
            </div>
          </form>
        </section>

        {selected && (
          <section className="admin-card submission-detail" id="submission-detail" ref={detailRef} aria-labelledby="submission-detail-title">
            <div className="submission-detail-heading">
              <div><span className="admin-eyebrow">SUBMISSION DETAILS</span><h2 id="submission-detail-title">{selected.name}</h2></div>
              <button className="admin-button admin-button-quiet" type="button" onClick={() => setSelected(null)} aria-label="Close submission details"><X size={16} aria-hidden="true" /> Close details</button>
            </div>
            <dl className="submission-detail-meta">
              <div><dt><Mail size={14} aria-hidden="true" /> Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
              <div><dt><Phone size={14} aria-hidden="true" /> Phone</dt><dd>{selected.phone || 'Not provided separately'}</dd></div>
              <div><dt><FileText size={14} aria-hidden="true" /> Subject</dt><dd>{selected.subject || 'Not provided'}</dd></div>
              {selected.company && <div><dt><Building2 size={14} aria-hidden="true" /> Company</dt><dd>{selected.company}</dd></div>}
              <div><dt><CalendarDays size={14} aria-hidden="true" /> Submitted</dt><dd>{formatSubmissionDate(selected.createdAt)}</dd></div>
            </dl>
            <div className="submission-full-message"><h3>Message</h3><p>{selected.message || 'No message text was provided.'}</p></div>
          </section>
        )}

        <section className="admin-card submission-results" aria-labelledby="submission-results-title" aria-busy={loading}>
          <div className="submission-results-heading">
            <div className="admin-card-heading">
              <span className="admin-card-icon" aria-hidden="true"><FileText size={19} /></span>
              <div><h2 id="submission-results-title">Submissions</h2><p>{loading ? 'Loading submissions…' : `${pagination.total} ${pagination.total === 1 ? 'submission' : 'submissions'} found`}</p></div>
            </div>
          </div>

          {loading ? (
            <div className="admin-loading submission-loading" role="status">Loading form submissions…</div>
          ) : submissions.length === 0 ? (
            <div className="submission-empty" role="status">
              <span aria-hidden="true"><FileText size={24} /></span>
              <h3>No submissions found</h3>
              <p>New contact form messages will appear here after they are received.</p>
            </div>
          ) : (
            <>
              <div className="submission-list">
                {submissions.map((submission) => (
                  <article className="submission-item" key={submission.id}>
                    <div className="submission-item-main">
                      <div className="submission-item-heading">
                        <div><h3>{submission.name}</h3><a href={`mailto:${submission.email}`}>{submission.email}</a></div>
                        <time dateTime={toDateTimeAttribute(submission.createdAt)}>{formatSubmissionDate(submission.createdAt)}</time>
                      </div>
                      <p className="submission-item-summary">{submission.subject && <strong>{submission.subject}: </strong>}{submission.message}</p>
                      <div className="submission-item-meta">
                        {submission.phone && <span><Phone size={14} aria-hidden="true" /> {submission.phone}</span>}
                        {submission.company && <span><Building2 size={14} aria-hidden="true" /> {submission.company}</span>}
                      </div>
                    </div>
                    <div className="submission-item-actions">
                      <button className="admin-button admin-button-quiet" type="button" onClick={() => setSelected(selected?.id === submission.id ? null : submission)} aria-expanded={selected?.id === submission.id} aria-controls={selected?.id === submission.id ? 'submission-detail' : undefined}>
                        <Eye size={15} aria-hidden="true" /> {selected?.id === submission.id ? 'Details open' : 'View details'}
                      </button>
                      <button className="admin-button admin-button-danger" type="button" onClick={() => deleteSubmission(submission)} disabled={Boolean(deletingId)}>
                        <Trash2 size={15} aria-hidden="true" /> {deletingId === submission.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="submission-pagination" aria-label="Submission pages">
                <span>Page {pagination.page}{totalPages ? ` of ${totalPages}` : ''}</span>
                <div>
                  <button className="admin-button admin-button-quiet" type="button" onClick={() => loadSubmissions(pagination.page - 1)} disabled={loading || pagination.page <= 1}>
                    <ChevronLeft size={16} aria-hidden="true" /> Previous
                  </button>
                  <button className="admin-button admin-button-quiet" type="button" onClick={() => loadSubmissions(pagination.page + 1)} disabled={loading || pagination.page >= totalPages}>
                    Next <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </AdminLayout>
  );
}
