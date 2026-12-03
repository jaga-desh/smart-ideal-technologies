import { ArrowUpRight, Linkedin, MoveUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-intro">
            <Brand light />
            <p>Websites and applications shaped around business goals and their audiences.</p>
          </div>
          <div className="footer-cta">
            <span className="eyebrow eyebrow-light">Have a project in mind?</span>
            <Link to="/contact" className="footer-talk">Let&apos;s make it happen <MoveUpRight size={19} /></Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Smart Ideal Technologies</span>
          <nav className="footer-links" aria-label="Footer navigation">
            <Link to="/">Home</Link>
            <Link to="/about">About Us</Link>
            <Link to="/services">Services</Link>
            <Link to="/contact">Contact Us</Link>
            <Link className="footer-admin-link" to="/admin/login">Admin Login</Link>
          </nav>
          <a className="social-link" href="https://www.linkedin.com/company/smart-ideal-it-solutions/" target="_blank" rel="noopener noreferrer" aria-label="Smart Ideal Technologies on LinkedIn">
            <Linkedin size={17} /> <span>LinkedIn</span> <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </footer>
  );
}
