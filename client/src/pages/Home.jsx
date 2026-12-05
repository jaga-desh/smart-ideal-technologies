import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Compass,
  Lightbulb,
  Layers3,
  Monitor,
  MousePointer2,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import CTASection from '../components/CTASection.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { useCompanyProfile } from '../context/useCompanyProfile.js';

const HERO_COPY_BEFORE_EMPHASIS = 'Websites and applications designed around ';
const HERO_COPY_EMPHASIS = 'your goals.';

function renderHeroLetters(text, startIndex = 0) {
  return Array.from(text, (character, index) => (
    <span
      key={startIndex + index}
      className="home-hero-letter"
      style={{ '--hero-letter-delay': `${(startIndex + index) * 22}ms` }}
    >
      {character}
    </span>
  ));
}

const principles = [
  {
    icon: Compass,
    number: '01',
    title: 'Understand the goals',
    description: 'Begin with each client’s business goals and the audience they want to reach.',
  },
  {
    icon: UsersRound,
    number: '02',
    title: 'Design for people',
    description: 'Shape user-friendly web and application experiences around the people who use them.',
  },
  {
    icon: Lightbulb,
    number: '03',
    title: 'Connect design and development',
    description: 'Bring design, front-end work, and full-stack development together around the brief.',
  },
];

const technologyGroups = [
  { title: 'Back-end development', tools: ['Symfony', 'MVC architecture', 'Application back ends'] },
  { title: 'Front-end development', tools: ['React', 'Component-based interfaces', 'Interactive experiences'] },
];

const statisticFields = [
  { key: 'yearsInOperation', label: 'Years in operation' },
  { key: 'projectsDelivered', label: 'Projects delivered' },
  { key: 'clientsSupported', label: 'Clients supported' },
];

function HomeTechnologyVisual() {
  return (
    <div className="home-tech-visual" aria-hidden="true">
      <div className="home-visual-orbit home-visual-orbit-outer" />
      <div className="home-visual-orbit home-visual-orbit-inner" />
      <svg className="home-visual-connectors" viewBox="0 0 480 420" fill="none">
        <path d="M240 210 106 95M240 210 374 95M240 210 106 325M240 210l134 115" />
      </svg>
      <div className="home-visual-center">
        <span className="home-visual-mark"><span /><span /><span /><span /></span>
        <span className="home-visual-name">SMART IDEAL</span>
        <strong>Technology,<br />with intention.</strong>
        <span className="home-visual-rule" />
        <span className="home-visual-caption">THOUGHTFUL BY DESIGN</span>
      </div>
      <div className="home-visual-node home-visual-node-web">
        <span><Monitor size={18} /></span><b>Web</b>
      </div>
      <div className="home-visual-node home-visual-node-apps">
        <span><Blocks size={18} /></span><b>Applications</b>
      </div>
      <div className="home-visual-node home-visual-node-uiux">
        <span><MousePointer2 size={18} /></span><b>UI/UX</b>
      </div>
      <div className="home-visual-node home-visual-node-fullstack">
        <span><Layers3 size={18} /></span><b>Full-stack</b>
      </div>
      <span className="home-visual-spark home-visual-spark-one">✳</span>
      <span className="home-visual-spark home-visual-spark-two">✳</span>
    </div>
  );
}

export default function Home() {
  const { profile } = useCompanyProfile();
  const [statistics, setStatistics] = useState({
    yearsInOperation: null,
    projectsDelivered: null,
    clientsSupported: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/homepage-statistics', { cache: 'no-store', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Homepage statistics are unavailable.');
        return response.json();
      })
      .then((result) => {
        setStatistics((current) => ({ ...current, ...result.statistics }));
      })
      .catch(() => {
        // Keep the pending labels if the statistics API is temporarily unavailable.
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <h1 id="home-hero-title" aria-label="Websites and applications designed around your goals.">
              <span aria-hidden="true">
                {renderHeroLetters(HERO_COPY_BEFORE_EMPHASIS)}
                <em>{renderHeroLetters(HERO_COPY_EMPHASIS, Array.from(HERO_COPY_BEFORE_EMPHASIS).length)}</em>
              </span>
            </h1>
            <p>{profile?.description || 'Smart Ideal Technologies works with clients to understand their business goals and audience, then designs and develops websites and applications through web design, application design, UI/UX, front-end, and full-stack development.'}</p>
            <div className="home-hero-actions">
              <Link to="/services" className="button button-dark">Explore services <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link to="/contact" className="button button-outline">Contact us <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
            <div className="home-hero-note"><span className="home-hero-note-mark" aria-hidden="true">SIT</span><span>Understand the brief.<br />Design for the audience.</span></div>
          </div>
          <HomeTechnologyVisual />
        </div>
        <div className="container home-hero-meta"><span>SMART IDEAL TECHNOLOGIES</span><span>WEB | APPLICATIONS | UI/UX</span></div>
      </section>

      <section className="home-intro home-section" aria-labelledby="home-intro-title">
        <div className="container home-intro-grid">
          <div className="home-intro-aside">
            <span className="eyebrow">ABOUT SMART IDEAL</span>
            <span className="home-intro-aside-note">A more considered<br />kind of tech partner</span>
          </div>
          <div className="home-intro-copy">
            <h2 id="home-intro-title">Design and development start with understanding <em>your audience.</em></h2>
            <p>Smart Ideal Technologies specializes in web design, application design, and user experience. The team works closely with clients to understand business goals and target audiences, then creates high-quality, budget-conscious digital solutions.</p>
            <Link to="/about" className="text-link">Get to know us <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="home-principles home-section" aria-label="Why choose Smart Ideal Technologies">
        <div className="container">
          <SectionHeading eyebrow="HOW WE WORK" title="Begin with goals and audience." description="The company describes a collaborative approach to understanding each client’s business goals and target audience before shaping a solution." />
          <div className="home-principles-grid">
            {principles.map(({ icon: Icon, number, title, description }) => (
              <article className="home-principle-card" key={number}>
                <div className="home-principle-top"><span>{number}</span><Icon size={21} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-technology home-section" aria-labelledby="home-technology-title">
        <div className="container home-technology-layout">
          <div className="home-technology-intro">
            <span className="eyebrow eyebrow-light">THE BUILDING BLOCKS</span>
            <h2 id="home-technology-title">Our Technology Expertise</h2>
            <p>Smart Ideal Technologies highlights Symfony for back-end development and React for dynamic, interactive front-end experiences.</p>
          </div>
          <div className="home-technology-groups">
            {technologyGroups.map(({ title, tools }) => (
              <article className="home-technology-group" key={title}>
                <h3>{title}</h3>
                <ul>
                  {tools.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-stats home-section" aria-labelledby="home-stats-title">
        <div className="container home-stats-layout">
          <div>
            <span className="eyebrow">COMPANY FACTS</span>
            <h2 id="home-stats-title">Company statistics.</h2>
            <p>Figures shown here are maintained by the company.</p>
          </div>
          <dl className="home-stats-grid">
            {statisticFields.map(({ key, label }) => (
              <div className="home-stat-card" key={label}>
                <dt>{label}</dt>
                <dd>{statistics[key] == null ? 'Pending' : statistics[key].toLocaleString()}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="approach-section section-pad">
        <div className="container approach-grid">
          <div className="approach-lead"><span className="eyebrow eyebrow-light">HOW WE WORK</span><h2>Understand the goal. Design for the <em>audience.</em></h2><p>The company works closely with clients to understand business goals and target audiences, then uses that context to shape the design and development work.</p><Link to="/about" className="text-link text-link-light">Our approach <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="approach-steps">
            <div className="approach-step"><span>01</span><div><h3>Understand the goals</h3><p>Learn about the client’s business goals and the people the project needs to reach.</p></div><ArrowUpRight size={17} aria-hidden="true" /></div>
            <div className="approach-step"><span>02</span><div><h3>Shape the experience</h3><p>Apply web, application, and user experience design to the project brief.</p></div><ArrowUpRight size={17} aria-hidden="true" /></div>
            <div className="approach-step"><span>03</span><div><h3>Develop across the stack</h3><p>Bring front-end and back-end development together with React and Symfony expertise.</p></div><ArrowUpRight size={17} aria-hidden="true" /></div>
          </div>
        </div>
      </section>

      <CTASection title="Let’s talk about your next step." description="Tell us what you’re looking to improve. We can start with a conversation." />
    </>
  );
}
