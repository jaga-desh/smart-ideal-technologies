import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CTASection({ title = 'Ready to move your business forward?', description = 'Tell us what you’re working toward. We’ll help you find a practical place to start.', actionLabel = 'Start a conversation' }) {
  return (
    <section className="cta-section">
      <div className="cta-orbit cta-orbit-one" />
      <div className="cta-orbit cta-orbit-two" />
      <div className="container cta-inner">
        <div>
          <span className="eyebrow eyebrow-light">Your next step starts here</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <Link className="button button-lime" to="/contact">{actionLabel} <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
