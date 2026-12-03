import { ArrowDown, ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import CTASection from '../components/CTASection.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import ServiceCard from '../components/ServiceCard.jsx';
import { services } from '../data/services.js';

const steps = [
  { number: '01', title: 'Understand goals and audience', description: 'Start by learning about the client’s business goals and the audience for the website or application.' },
  { number: '02', title: 'Shape the experience', description: 'Use design and user experience practices to make the product visually clear and user-friendly.' },
  { number: '03', title: 'Develop across the stack', description: 'Bring front-end and back-end development together with React and Symfony expertise.' },
];

export default function Services() {
  return (
    <>
      <section className="page-hero services-page-hero" aria-labelledby="services-page-title">
        <div className="container page-hero-inner">
          <div className="page-hero-copy">
            <span className="eyebrow"><span className="eyebrow-line" /> WEB AND APPLICATION SERVICES</span>
            <h1 id="services-page-title">Design and development for <em>digital experiences.</em></h1>
            <p>Explore web design and development, application design, UI/UX, front-end development, Symfony back ends, React interfaces, and full-stack development.</p>
            <a href="#our-services" className="text-link">Explore the services <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          <div className="services-hero-art" aria-hidden="true">
            <div className="service-art-card art-card-back"><span>IDEAS INTO ACTION</span><div className="art-line" /><div className="art-line short" /><div className="art-chip">PLAN <ArrowUpRight size={12} /></div></div>
            <div className="service-art-card art-card-front"><span className="art-check"><Check size={16} /></span><span>THE RIGHT FIT</span><b>Technology<br />with purpose.</b><div className="art-progress"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><small>Built around your goals</small></div>
            <span className="art-spark">✳</span>
          </div>
        </div>
        <div className="container page-hero-meta"><span>SEVEN SERVICE AREAS</span><span>SMART IDEAL TECHNOLOGIES</span></div>
      </section>

      <section className="services-list-section section-pad" id="our-services" aria-label="Our seven services">
        <div className="container">
          <div className="section-row">
            <SectionHeading eyebrow="OUR SERVICES" title="Seven connected capabilities." description="Services span web and application design, user experience, and front-end, back-end, and full-stack development." />
            <span className="service-list-note">DESIGN + DEVELOPMENT<br />One practical next step</span>
          </div>
          <div className="services-grid services-grid-page">
            {services.map((service) => <ServiceCard key={service.number} service={service} benefit={service.benefit} />)}
          </div>
        </div>
      </section>

      <section className="process-section section-pad" aria-label="How we work">
        <div className="container process-grid">
          <div className="process-intro"><span className="eyebrow eyebrow-light">A SIMPLE WAY TO START</span><h2>Good outcomes come from <em>good collaboration.</em></h2><p>We keep the work open, practical, and connected to the goals you care about.</p><Link to="/contact" className="text-link text-link-light">Talk through an idea <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="process-list">
            {steps.map((step) => <article className="process-item" key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.description}</p></div><ArrowUpRight size={17} aria-hidden="true" /></article>)}
          </div>
        </div>
      </section>

      <section className="service-fit-section section-pad" aria-label="Start a conversation">
        <div className="container fit-grid">
          <div><span className="eyebrow">THE RIGHT STARTING POINT</span><h2>Not sure what you need yet?</h2></div>
          <div><p>That&apos;s a perfectly good place to begin. Tell us what feels harder than it should, where you want to go, or what you&apos;re curious about. We&apos;ll help you think it through.</p><Link to="/contact" className="button button-dark">Contact us <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        </div>
      </section>

      <CTASection title="Let’s find the right solution for you." />
    </>
  );
}
