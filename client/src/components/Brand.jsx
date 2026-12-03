import { Link } from 'react-router-dom';
import { SITE_NAME } from '../seoConfig.js';

export default function Brand({ light = false }) {
  const words = SITE_NAME.split(/\s+/);
  const primaryName = words.length > 1 ? words.slice(0, -1).join(' ') : SITE_NAME;
  const secondaryName = words.length > 1 ? words.at(-1) : '';

  return (
    <Link className={`brand${light ? ' brand-light' : ''}`} to="/" aria-label={`${SITE_NAME} home`}>
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span className="brand-name">
        <strong>{primaryName}</strong>
        {secondaryName && <small>{secondaryName}</small>}
      </span>
    </Link>
  );
}
