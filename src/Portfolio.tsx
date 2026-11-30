import { useEffect, useRef, useState } from 'react';
import { projects, commercialProjects, profile, projectSkills as skills } from './data';
import type { PanelId } from './data';
import { Arrow } from './icons';
import { GoodStamp } from './components/GoodStamp';
import { ProjectMap } from './components/ProjectMap';
import { ProjectModule } from './components/ProjectModule';
import './portfolio.css';

export default function Portfolio({
  onWorld,
  onOpen,
}: {
  onWorld: () => void;
  onOpen: (id: PanelId) => void;
}) {
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [copied, setCopied] = useState(false),
    [copyFailed, setCopyFailed] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const container = useRef<HTMLDivElement>(null);
  const filter = skills.find((s) => s.name === selectedSkill);
  const visible = filter ? projects.filter((p) => filter.projects.includes(p.id)) : projects;
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const sections = [...root.querySelectorAll<HTMLElement>('main > section')];
    const header = root.querySelector<HTMLElement>('.bp-header');
    let frame = 0;
    function update() {
      frame = 0;
      if (!root) return;
      const max = root.scrollHeight - root.clientHeight;
      root.style.setProperty(
        '--read-progress',
        String(max > 0 ? Math.max(0, Math.min(1, root.scrollTop / max)) : 0),
      );
      // Read the section under the sticky header in the same scheduled frame
      // as progress. No intersection ratio or stale observer entries to reconcile.
      const marker = root.getBoundingClientRect().top + (header?.offsetHeight ?? 0) + 32;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > marker) break;
        current = section;
      }
      if (current) setActiveSection(current.id.replace('bp-', ''));
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    root.addEventListener('scroll', scroll, { passive: true });
    const resize = new ResizeObserver(scroll);
    const main = root.querySelector('main');
    if (main) resize.observe(main);
    update();
    return () => {
      root.removeEventListener('scroll', scroll);
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, []);
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = 'true';
            reveal.unobserve(entry.target);
          }
      },
      { root, rootMargin: '0px 0px 80px 0px', threshold: 0.02 },
    );
    root
      .querySelectorAll('.bp-project:not([data-revealed])')
      .forEach((card) => reveal.observe(card));
    return () => reveal.disconnect();
  }, [selectedSkill]);
  function jump(id: string) {
    setActiveSection(id);
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (id === 'overview') container.current?.scrollTo({ top: 0, behavior });
    else
      container.current
        ?.querySelector<HTMLElement>(`#bp-${id}`)
        ?.scrollIntoView({ behavior, block: 'start' });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }
  return (
    <div className="portfolio" ref={container}>
      <a className="bp-access-link" href="#bp-work">
        Go to selected work
      </a>
      <header className="bp-header">
        <div className="bp-reading-progress" aria-hidden="true" />
        <button
          className="bp-brand"
          onClick={() => jump('overview')}
          aria-label="Portfolio overview"
        >
          <span className="bp-brand-mark">
            e<span>n</span>
            <i>✳</i>
          </span>
          <span>
            EMIL NIGAY<small>FRONTEND ENGINEER / SEOUL</small>
          </span>
        </button>
        <nav aria-label="Portfolio navigation">
          {['overview', 'work', 'about'].map((id) => (
            <button
              key={id}
              onClick={() => jump(id)}
              aria-current={activeSection === id ? 'location' : undefined}
            >
              {id === 'work' ? 'Selected work' : id}
            </button>
          ))}
          <button onClick={() => onOpen('resume')}>
            Résumé <Arrow diagonal />
          </button>
        </nav>
        <button className="bp-world-link" onClick={onWorld}>
          <span>←</span> Back to world <i>3D</i>
        </button>
      </header>
      <main className="bp-main">
        <section className="bp-hero" id="bp-overview" aria-labelledby="bp-title">
          <div className="bp-hero-copy">
            <div className="bp-kicker">
              <span className="bp-status-light" /> OPEN TO REMOTE OPPORTUNITIES{' '}
              <span>/ SEOUL, KR</span>
            </div>
            <p className="bp-hello">FRONTEND ENGINEER. CREATIVE BUILDER.</p>
            <h1 id="bp-title" aria-label="I make good things.">
              I MAKE
              <br />
              <GoodStamp />
              <br />
              THINGS<span className="bp-title-period">.</span>
            </h1>
            <p className="bp-hero-description">
              I’m Emil, a frontend engineer based in Seoul.
              <br />I turn complex ideas into useful digital experiences—with a little personality
              along the way.
            </p>
            <div className="bp-hero-actions">
              <button className="bp-primary" onClick={() => jump('work')}>
                Follow the work <Arrow />
              </button>
              <button className="bp-text-button" onClick={() => jump('contact')}>
                Let’s talk <Arrow diagonal />
              </button>
            </div>
            <div className="bp-hero-footnote">
              <span>SERIOUS ABOUT THE DETAILS.</span>
              <span>PLAYFUL ABOUT THE POSSIBILITIES.</span>
            </div>
          </div>
          <ProjectMap
            onOpen={onOpen}
            selectedSkill={selectedSkill}
            onSkill={(skill) => setSelectedSkill(selectedSkill === skill ? null : skill)}
          />
        </section>
        <div className="bp-proof">
          <div>
            <strong>
              4<span>+</span>
            </strong>
            <p>
              Years building
              <br />
              <b>production applications</b>
            </p>
          </div>
          <div>
            <strong>03</strong>
            <p>
              Industries explored
              <br />
              <b>Education · Security · Commerce</b>
            </p>
          </div>
          <div>
            <strong>01</strong>
            <p>
              Independent product
              <br />
              <b>Built across the entire stack</b>
            </p>
          </div>
          <span className="bp-proof-note">IDEAS → INTERFACES → REAL PRODUCTS</span>
        </div>
        <section className="bp-work" id="bp-work" aria-labelledby="bp-work-title">
          <aside className="bp-work-rail">
            <span className="bp-section-index">01 / SELECTED WORK</span>
            <h2 id="bp-work-title">
              Real work.
              <br />
              <em>Good stories.</em>
            </h2>
            <p>A few things I’ve helped bring to life. Choose a skill to see it in practice.</p>
            <button
              className={`bp-filter-all ${!selectedSkill ? 'active' : ''}`}
              onClick={() => setSelectedSkill(null)}
              aria-pressed={!selectedSkill}
            >
              All work <span>04</span>
            </button>
            <div className="bp-skill-filters" aria-label="Filter projects by skill">
              {skills.map((s) => (
                <button
                  key={s.name}
                  onClick={() => setSelectedSkill(selectedSkill === s.name ? null : s.name)}
                  aria-pressed={s.name === selectedSkill}
                >
                  <span className="bp-filter-port" />
                  {s.name}
                  <span>{s.projects.length}</span>
                </button>
              ))}
            </div>
            <div className="bp-rail-note">
              <span>↳</span>These connections come from
              <br />
              real project experience.
            </div>
          </aside>
          <div className="bp-modules">
            <div className="bp-work-count" role="status">
              <span>
                {selectedSkill
                  ? `${selectedSkill} → ${visible.length} ${visible.length === 1 ? 'project' : 'projects'}`
                  : 'FOUR PROJECTS. FOUR DIFFERENT CHALLENGES.'}
              </span>
              {selectedSkill && (
                <button onClick={() => setSelectedSkill(null)}>Clear filter ×</button>
              )}
              <span>{String(visible.length).padStart(2, '0')} MODULES</span>
            </div>
            {visible.map((p) => (
              <ProjectModule key={p.id} project={p} selectedSkill={selectedSkill} onOpen={onOpen} />
            ))}
            <div className="bp-work-end">
              <span>✳</span>
              <p>
                The common thread?
                <br />
                <strong>Making complicated things feel simple.</strong>
              </p>
            </div>
          </div>
        </section>
        <section className="bp-about" id="bp-about" aria-labelledby="bp-about-title">
          <div className="bp-about-copy">
            <span className="bp-section-index">02 / THE PERSON BEHIND THE PLANS</span>
            <h2 id="bp-about-title">
              A builder.
              <br />A curious human.
              <br />
              <em>Your next teammate?</em>
            </h2>
            <p>
              I’m Emil, a frontend developer based in Seoul. I work with React, Next.js, and
              TypeScript, connecting interfaces with the APIs and data that make them useful.
            </p>
            <p>
              My commercial work spans tutoring, cybersecurity, and commerce. My own project, Rinae
              Korean, lets me build a complete product - from the learning experience to its
              database.
            </p>
            <button className="bp-text-button" onClick={() => onOpen('about')}>
              A little more about me <Arrow diagonal />
            </button>
            <div className="bp-about-location">
              <span className="bp-status-light" /> Seoul, South Korea <span>UTC +09:00</span>
            </div>
          </div>
          <div className="bp-experience">
            <div className="bp-experience-heading">
              <span>THE PATH SO FAR</span>
              <span>2021 → 2026</span>
            </div>
            {commercialProjects.map((p) => (
              <button key={p.id} onClick={() => onOpen(p.id)}>
                <span className="bp-timeline-dot" />
                <span className="bp-job-date">{p.years}</span>
                <span className="bp-job-name">{p.name}</span>
                <span className="bp-job-role">{p.role}</span>
                <Arrow diagonal />
              </button>
            ))}
            <div className="bp-education">
              <span>2019 — 2023</span>
              <strong>Bucheon University</strong>
              <p>Bachelor of Computer Science</p>
            </div>
            <button className="bp-resume-link" onClick={() => onOpen('resume')}>
              View my résumé <Arrow diagonal />
            </button>
          </div>
        </section>
        <section className="bp-contact" id="bp-contact" aria-labelledby="bp-contact-title">
          <div>
            <span className="bp-section-index">03 / NEXT CONNECTION</span>
            <h2 id="bp-contact-title">
              Good things start
              <br />
              with a <em>hello.</em>
              <span>✳</span>
            </h2>
            <p>
              I’m open to remote frontend opportunities.
              <br />
              Have a thoughtful product and a place on your team?
            </p>
          </div>
          <div className="bp-contact-links">
            <a className="bp-email" href={`mailto:${profile.email}`}>
              {profile.email}
              <Arrow diagonal />
            </a>
            <div className="bp-contact-actions">
              <button onClick={copy}>{copied ? '✓ Email copied' : 'Copy email address'}</button>
              <a href={profile.github} target="_blank" rel="noreferrer">
                GitHub <Arrow diagonal />
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <Arrow diagonal />
              </a>
            </div>
            <span className="bp-copy-status" role="status">
              {copyFailed
                ? 'Please select and copy the email address above.'
                : copied
                  ? 'Email copied to clipboard.'
                  : ''}
            </span>
          </div>
        </section>
        <footer className="bp-footer">
          <span>© {new Date().getFullYear()} EMIL NIGAY</span>
          <span>REAL WORK / DIFFERENT DIMENSIONS</span>
          <button onClick={onWorld}>
            Explore the world <Arrow diagonal />
          </button>
        </footer>
      </main>
    </div>
  );
}
