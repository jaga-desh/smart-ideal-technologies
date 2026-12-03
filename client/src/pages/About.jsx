import {
  ArrowRight,
  Compass,
  Lightbulb,
  MessageCircle,
  Target,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import CTASection from '../components/CTASection.jsx';
import { useCompanyProfile } from '../context/useCompanyProfile.js';
import SectionHeading from '../components/SectionHeading.jsx';

const companyFocus = [
  {
    icon: Target,
    title: 'Web and application design',
    text: 'Create visually appealing, user-friendly websites and applications that support clients’ business goals and target audiences.',
  },
  {
    icon: Compass,
    title: 'Symfony and React development',
    text: 'Use Symfony for back-end systems and React for responsive, interactive front-end experiences, with full-stack integration across both.',
  },
];

const approach = [
  { icon: Target, title: 'Understand business goals', text: 'Work closely with clients to learn what they want their website or application to achieve.' },
  { icon: UsersRound, title: 'Consider the audience', text: 'Use the needs of the intended audience to guide design and user experience decisions.' },
  { icon: Lightbulb, title: 'Plan within the brief', text: 'Shape high-quality, budget-conscious design solutions around the goals and audience.' },
];

const capabilities = [
  { icon: MessageCircle, title: 'Web and application work', text: 'The company’s focus includes web design, web development, application design, and UX design.' },
  { icon: UsersRound, title: 'Front-end development', text: 'Develop interactive, responsive user interfaces with React and component-based front-end patterns.' },
  { icon: Compass, title: 'Full-stack development', text: 'Connect the front end and back end through the company’s React and Symfony expertise.' },
];

export default function About() {
  const { profile } = useCompanyProfile();

  return (
    <>
      <section className="page-hero about-page-hero" aria-labelledby="about-page-title">
        <div className="container page-hero-inner">
          <div className="page-hero-copy">
            <span className="eyebrow"><span className="eyebrow-line" /> A LITTLE ABOUT US</span>
            <h1 id="about-page-title">Web and application experiences shaped around <em>your goals.</em></h1>
            <p>{profile?.description || 'Smart Ideal Technologies specializes in web design, application design, user experience, and development.'}</p>
          </div>
          <div className="about-art" aria-hidden="true">
            <div className="about-art-ring ring-one" />
            <div className="about-art-ring ring-two" />
            <div className="about-art-core"><span>SI</span><b>T</b></div>
            <span className="about-art-label label-one">THOUGHTFUL BY DESIGN</span>
            <span className="about-art-label label-two">MADE TO MOVE YOU FORWARD</span>
            <span className="about-art-star">✳</span>
          </div>
        </div>
        <div className="container page-hero-meta"><span>OUR STORY</span><span>SMART IDEAL TECHNOLOGIES</span></div>
      </section>

      <section className="story-section section-pad about-who-section" aria-labelledby="about-who-title">
        <div className="container story-grid">
          <div className="story-label">
            <span className="eyebrow">WHO WE ARE</span>
            <span className="story-marker"><span>A more<br />considered<br />kind of tech partner</span></span>
          </div>
          <div className="story-copy">
            <h2 id="about-who-title">We design and develop websites and applications for <em>real audiences.</em></h2>
            <p>Smart Ideal Technologies is a design service provider specializing in web design, application design, and user experience. Its services also include web development and front-end development.</p>
            <p>The team works closely with clients to understand business goals and target audiences, then creates visually appealing, user-friendly, high-quality, and budget-conscious solutions.</p>
            <Link to="/services" className="text-link">Explore our services <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="about-mission-section section-pad" aria-label="Company focus">
        <div className="container">
          <SectionHeading eyebrow="OUR FOCUS" title="Design and development across the experience." description="The company brings web and application design together with user experience and full-stack development capabilities." />
          <div className="about-mission-grid">
            {companyFocus.map(({ icon: Icon, title, text }, index) => (
              <article className="about-mission-card" key={title}>
                <div className="about-mission-card-top"><span>0{index + 1}</span><Icon size={22} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="values-section section-pad" aria-label="Our approach">
        <div className="container">
          <SectionHeading eyebrow="OUR APPROACH" title="Begin with goals and audience." description="The LinkedIn company profile describes close client collaboration to understand business goals and target audiences." />
          <div className="values-grid">
            {approach.map(({ icon: Icon, title, text }, index) => (
              <article className="value-card" key={title}>
                <div className="value-top"><span>0{index + 1}</span><Icon size={21} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-why-section section-pad" aria-label="Development capabilities">
        <div className="container">
          <SectionHeading eyebrow="DEVELOPMENT CAPABILITIES" title="Symfony, React, and full-stack development." description="The profile describes Symfony back-end systems, React front-end interfaces, and the ability to integrate both across an application." />
          <div className="about-why-grid">
            {capabilities.map(({ icon: Icon, title, text }, index) => (
              <article className="about-why-card" key={title}>
                <div className="about-why-card-top"><span>0{index + 1}</span><Icon size={21} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CTASection
        title="A good working relationship starts with a conversation."
        description="Tell us what you are working toward, and we can talk through a practical place to start."
        actionLabel="Contact us"
      />
    </>
  );
}
