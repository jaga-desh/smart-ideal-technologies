import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ServiceCard({ service, compact = false, benefit }) {
  const Icon = service.icon;
  const cardClass = `service-card${compact ? ' service-card-compact' : ''}${benefit ? ' service-card-rich' : ''}`;
  return (
    <article className={cardClass}>
      <div className="service-card-top">
        <span className="service-number">{service.number}</span>
        <span className="service-icon" aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
      </div>
      <div className="service-card-copy">
        <h3>{service.title}</h3>
        <p>{service.description}</p>
        {benefit && <div className="service-card-benefit"><span>Potential benefit</span><p>{benefit}</p></div>}
      </div>
      <div className="service-card-bottom">
        <span>{service.tag}</span>
        <Link to="/contact" aria-label={`${benefit ? 'Contact us about' : 'Discuss'} ${service.title}`}>
          {benefit && <span className="service-card-contact-label">Contact us</span>}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
