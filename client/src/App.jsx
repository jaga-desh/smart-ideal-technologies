import { lazy, Suspense, useEffect } from 'react';
import { Link, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import PageSeo from './components/PageSeo.jsx';
import { CompanyProfileProvider } from './context/CompanyProfileContext.jsx';
import { AdminAuthProvider, ProtectedAdminRoute } from './admin/AdminAuth.jsx';
import Home from './pages/Home.jsx';

const About = lazy(() => import('./pages/About.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const AdminLogin = lazy(() => import('./admin/AdminLogin.jsx'));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard.jsx'));
const AdminSubmissions = lazy(() => import('./admin/AdminSubmissions.jsx'));
const AdminStatistics = lazy(() => import('./admin/AdminStatistics.jsx'));

function NotFound() {
  return (
    <section className="page-hero not-found-page" aria-labelledby="not-found-title">
      <div className="container page-hero-inner">
        <div className="page-hero-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> 404 | PAGE NOT FOUND</span>
          <h1 id="not-found-title">We can&apos;t find that page.</h1>
          <p>The address may be incorrect or the page may have moved. You can return to the home page and continue from there.</p>
          <Link className="button button-dark" to="/">Return to home</Link>
        </div>
      </div>
    </section>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PublicLayout() {
  return (
    <CompanyProfileProvider>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <Suspense fallback={<div className="route-loading" role="status">Loading page…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </CompanyProfileProvider>
  );
}

function AdminLoginRoute() {
  return <AdminAuthProvider><AdminLogin /></AdminAuthProvider>;
}

function AdminDashboardRoute() {
  return (
    <AdminAuthProvider>
      <ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>
    </AdminAuthProvider>
  );
}

function AdminSubmissionsRoute() {
  return (
    <AdminAuthProvider>
      <ProtectedAdminRoute><AdminSubmissions /></ProtectedAdminRoute>
    </AdminAuthProvider>
  );
}

function AdminStatisticsRoute() {
  return (
    <AdminAuthProvider>
      <ProtectedAdminRoute><AdminStatistics /></ProtectedAdminRoute>
    </AdminAuthProvider>
  );
}

export default function App() {
  return (
    <>
      <PageSeo />
      <ScrollToTop />
      <Suspense fallback={<div className="route-loading" role="status">Loading page…</div>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<Services />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/admin/login" element={<AdminLoginRoute />} />
          <Route path="/admin" element={<AdminDashboardRoute />} />
          <Route path="/admin/submissions" element={<AdminSubmissionsRoute />} />
          <Route path="/admin/statistics" element={<AdminStatisticsRoute />} />
        </Routes>
      </Suspense>
    </>
  );
}
