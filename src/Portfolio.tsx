import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { projects, profile } from './data';
import type { PanelId, Project, ProjectId } from './data';
import { Arrow } from './icons';
import './portfolio.css';

const skills = [
  { name: 'React', projects: ['rinae', 'fineteacher', 'glotr'] },
  { name: 'Next.js', projects: ['rinae', 'fineteacher', 'glotr'] },
  { name: 'TypeScript', projects: ['rinae', 'fineteacher'] },
  { name: 'GraphQL', projects: ['fineteacher'] },
  { name: 'Apollo Client', projects: ['fineteacher'] },
  { name: 'Vue.js', projects: ['wiki'] },
  { name: 'PostgreSQL', projects: ['rinae'] },
  { name: 'Prisma', projects: ['rinae'] },
  { name: 'Node.js', projects: ['fineteacher'] },
  { name: 'AI integration', projects: ['fineteacher'] },
  { name: 'Chart.js', projects: ['wiki'] },
  { name: 'SSR', projects: ['glotr'] },
];
const notes: Record<ProjectId, { kind: string; summary: string; built: string[]; outcome: string }> = {
  rinae: { kind: 'An independent product', summary: 'A new language. A whole world of possibility.', built: ['Lessons & interactive exercises', 'Learning progress', 'Database & application architecture'], outcome: 'Built and launched a complete independent learning platform.' },
  fineteacher: { kind: 'Education', summary: 'The right teacher. A clearer next step.', built: ['Teacher discovery & class scheduling', 'Career assessments & visual results', 'AI-assisted math problem generation'], outcome: 'Owned core frontend flows and contributed to backend logic.' },
  wiki: { kind: 'Cybersecurity', summary: 'Complex findings. Clear decisions.', built: ['URL submission & live scan results', 'Risk indicators & vulnerability guidance', 'Interactive security dashboards'], outcome: 'Connected scanning workflows, API data, and actionable reporting.' },
  glotr: { kind: 'E-commerce', summary: 'A big catalog. A better way to explore.', built: ['Product listings, filters & detail pages', 'Cart & checkout', 'Product & inventory administration'], outcome: 'Built core commerce features and improved SEO with server rendering.' },
};
export function ProjectMark({ id }: { id: ProjectId }) {
  if (id === 'rinae') return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 7c6-8 15 1 10 9 10-1 13 11 4 15 5 8-6 16-13 9-6 8-17 0-12-8C2 32 2 19 13 18 8 10 18 1 24 7Z" fill="currentColor"/><circle cx="24" cy="24" r="6" fill="#fff8df"/></svg>;
  if (id === 'fineteacher') return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="m8 13 16-7 16 7-16 8Z" fill="currentColor"/><path d="M12 21v14l12 7 12-7V21l-12 6Z" fill="currentColor" opacity=".65"/></svg>;
  if (id === 'wiki') return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 5 16 6v13c0 9-7 15-16 20C15 39 8 33 8 24V11Z" fill="none" stroke="currentColor" strokeWidth="3"/><path d="m17 24 5 5 10-11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 15h30l-3 25H12Z" fill="currentColor" opacity=".8"/><path d="M17 17v-6a7 7 0 0 1 14 0v6" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M18 27h12" stroke="#fff7d8" strokeWidth="3"/></svg>;
}
function GoodStamp() {
  const [burst, setBurst] = useState(0);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(0), 1100);
    return () => window.clearTimeout(timer);
  }, [burst]);
  function stamp() {
    setMessage('Good, by design.');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setBurst(n => n + 1);
  }
  return <em className={burst ? 'bp-stamp is-stamped' : 'bp-stamp'}><button className="bp-good-stamp" onClick={stamp} aria-label="Make something good">GOOD<span className="bp-title-flower" aria-hidden="true">✳</span></button>{burst > 0 && <span className="bp-confetti" key={burst} aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--confetti-x': `${Math.cos(i / 16 * Math.PI * 2) * (65 + i % 3 * 20)}px`, '--confetti-y': `${Math.sin(i / 16 * Math.PI * 2) * (65 + i % 3 * 20)}px`, '--confetti-turn': `${i * 57}deg`, '--confetti-color': ['#a786d9', '#eaa25e', '#bdd993', '#f1b4d2'][i % 4] } as CSSProperties}/>)}</span>}<span className="sr-only" role="status">{message}</span></em>;
}
function Blueprint({ onOpen, selectedSkill, onSkill }: { onOpen: (id: PanelId) => void; selectedSkill: string | null; onSkill: (skill: string) => void }) {
  const [active, setActive] = useState<ProjectId | null>(null);
  const filter = skills.find(s => s.name === selectedSkill);
  const preview = projects.find(p => p.id === active);
  const positions = { rinae: [23, 20], fineteacher: [77, 20], wiki: [23, 78], glotr: [77, 78] };
  const connections = ['M280 210C220 210 224 84 128 84', 'M280 210C350 210 334 84 432 84', 'M280 210C209 210 230 328 128 328', 'M280 210C350 210 340 328 432 328'];
  function tilt(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--map-tilt-y', `${((event.clientX - r.left) / r.width - .5) * 3}deg`);
    event.currentTarget.style.setProperty('--map-tilt-x', `${-((event.clientY - r.top) / r.height - .5) * 3}deg`);
  }
  function settle(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty('--map-tilt-x', '0deg');
    event.currentTarget.style.setProperty('--map-tilt-y', '0deg');
    if (!event.currentTarget.contains(document.activeElement) && !document.querySelector('dialog[open]')) setActive(null);
  }
  return <div className="bp-map-shell">
    <div className="bp-diagram bp-map" aria-label="Interactive map of Emil’s projects" onPointerMove={tilt} onPointerLeave={settle} onBlur={event => { const next = event.relatedTarget; if (next && !event.currentTarget.contains(next) && !next.closest('dialog')) setActive(null); }}>
      <div className="bp-diagram-caption"><span>THE WORK, CONNECTED.</span><span>{active ? 'A LITTLE LOOK INSIDE ↙' : 'PICK A PROJECT ↗'}</span></div>
      <svg className="bp-wires" viewBox="0 0 560 420" aria-hidden="true">{projects.map((p, i) => <path key={p.id} data-project={p.id} className={active === p.id ? 'active' : filter?.projects.includes(p.id) ? 'connected' : ''} d={connections[i]}/>)}</svg>
      <div className={`bp-center-node ${preview ? 'is-preview' : ''}`}>{preview ? <button className="bp-live-preview" aria-label={`Preview ${preview.name} case study`} onClick={() => onOpen(preview.id)}><img src={preview.images[0].src} alt=""/><strong>{preview.name}</strong><small>{preview.tags.slice(0, 2).join(' · ')}</small><span>Take a closer look ↗</span></button> : <><div className="bp-monogram">e<span>n</span><i aria-hidden="true">✳</i></div><strong>EMIL NIGAY</strong><small>Frontend engineer.<br/>Full-stack curiosity.</small><span className="bp-node-coordinate">SEOUL → EVERYWHERE</span></>}</div>
      {projects.map(p => <button key={p.id} className={`bp-project-node bp-node-${p.id}`} data-related={filter ? String(filter.projects.includes(p.id)) : undefined} aria-label={`Open ${p.name} case study`} style={{ '--node-x': `${positions[p.id][0]}%`, '--node-y': `${positions[p.id][1]}%`, '--project-ink': p.ink, '--project-color': p.color } as CSSProperties} onPointerEnter={event => { if (event.pointerType === 'mouse') setActive(p.id); }} onFocus={() => setActive(p.id)} onClick={() => onOpen(p.id)}><span className="bp-node-symbol"><ProjectMark id={p.id}/></span><strong>{p.name}</strong><small>{p.tags[0]}</small><span className="bp-node-open"><Arrow diagonal/></span></button>)}
      <span className="bp-diagram-note">Different domains.<br/><em>The same thoughtful craft.</em></span><span className="bp-map-star" aria-hidden="true">✳</span>
    </div>
    <div className="bp-map-tools"><span>Try a connection</span><div aria-label="Highlight project connections by skill">{['React', 'Next.js', 'TypeScript', 'GraphQL', 'Vue.js', 'PostgreSQL'].map(skill => <button key={skill} aria-pressed={selectedSkill === skill} onClick={() => { setActive(null); onSkill(skill); }}>{skill}</button>)}</div><p role="status">{filter ? `${filter.name} connects to ${filter.projects.length} ${filter.projects.length === 1 ? 'project' : 'projects'}. The work below follows your selection.` : 'Hover or focus a project to peek inside.'}</p></div>
  </div>;
}
function ProjectModule({ project: p, selectedSkill, onOpen }: { project: Project; selectedSkill: string | null; onOpen: (id: PanelId) => void }) {
  const n = notes[p.id];
  const [imageIndex, setImageIndex] = useState(0);
  const picture = p.images[imageIndex];
  function cycle(direction: number) { setImageIndex(index => (index + direction + p.images.length) % p.images.length); }
  function cursor(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) { delete event.currentTarget.dataset.cursor; return; }
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--cursor-x', `${event.clientX - r.left}px`);
    event.currentTarget.style.setProperty('--cursor-y', `${event.clientY - r.top}px`);
    event.currentTarget.dataset.cursor = 'true';
  }
  return <article className={`bp-project bp-project-${p.id}`} style={{ '--project-ink': p.ink, '--project-color': p.color } as CSSProperties} aria-labelledby={`bp-project-${p.id}`}>
    <div className="bp-module-bar"><span><i/>{p.number} / {n.kind}</span><span>{p.id === 'rinae' ? 'PERSONAL PRODUCT' : 'COMMERCIAL WORK'}</span></div>
    <div className="bp-project-intro"><div><h3 id={`bp-project-${p.id}`}>{p.name}<span>↗</span></h3><p>{n.summary}</p></div><span className="bp-project-mark"><ProjectMark id={p.id}/></span></div>
    <button className="bp-project-image" onClick={() => onOpen(p.id)} onPointerMove={cursor} onPointerLeave={event => { delete event.currentTarget.dataset.cursor; }} onKeyDown={event => { if (p.images.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); cycle(event.key === 'ArrowRight' ? 1 : -1); } }} aria-label={`View ${p.name} case study`}><div className="bp-image-chrome"><span><i/><i/><i/></span><span>{p.url ? new URL(p.url).hostname.replace('www.', '') : p.name + ' / product view'}</span><span>↗</span></div><img key={picture.src} src={picture.src} alt={picture.alt} loading={p.id === 'rinae' ? 'eager' : 'lazy'}/><span className="bp-image-action">Explore the case study <Arrow diagonal/></span><span className="bp-floating-cursor" aria-hidden="true">OPEN<Arrow diagonal/></span></button>
    {p.images.length > 1 && <div className="bp-inline-gallery" aria-label={`${p.name} screenshots`}><p aria-live="polite">{picture.caption}</p><span>{imageIndex + 1} / {p.images.length}</span><button onClick={() => cycle(-1)} aria-label={`Previous ${p.name} screenshot`}>←</button><button onClick={() => cycle(1)} aria-label={`Next ${p.name} screenshot`}>→</button></div>}
    <div className="bp-project-details"><div className="bp-project-description"><p>{p.intro}</p><div className="bp-built"><span className="bp-label">WHAT I BUILT</span>{n.built.map(item => <span key={item}><i>↳</i>{item}</span>)}</div></div><dl><div><dt>MY ROLE</dt><dd>{p.role}</dd></div><div><dt>WHEN</dt><dd>{p.years}</dd></div><div><dt>STACK</dt><dd className="bp-stack">{p.tags.map(tag => <span key={tag} className={tag === selectedSkill ? 'selected' : ''}>{tag}</span>)}</dd></div></dl></div>
    <div className="bp-project-bottom"><p><span>DELIVERED</span>{n.outcome}</p><div><button onClick={() => onOpen(p.id)}>Case study <Arrow diagonal/></button>{p.url && <a href={p.url} target="_blank" rel="noreferrer">Live website <Arrow diagonal/></a>}</div></div>
  </article>;
}
export default function Portfolio({ onWorld, onOpen }: { onWorld: () => void; onOpen: (id: PanelId) => void }) {
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [copied, setCopied] = useState(false), [copyFailed, setCopyFailed] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const container = useRef<HTMLDivElement>(null);
  const filter = skills.find(s => s.name === selectedSkill);
  const visible = filter ? projects.filter(p => filter.projects.includes(p.id)) : projects;
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveSection(visible[0].target.id.replace('bp-', ''));
    }, { root, rootMargin: '-110px 0px -55% 0px', threshold: 0 });
    root.querySelectorAll('main > section').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!root) return;
      const max = root.scrollHeight - root.clientHeight;
      root.style.setProperty('--read-progress', String(max > 0 ? Math.max(0, Math.min(1, root.scrollTop / max)) : 0));
    }
    function scroll() { if (!frame) frame = requestAnimationFrame(update); }
    root.addEventListener('scroll', scroll, { passive: true });
    const resize = new ResizeObserver(scroll);
    const main = root.querySelector('main');
    if (main) resize.observe(main);
    update();
    return () => { root.removeEventListener('scroll', scroll); cancelAnimationFrame(frame); resize.disconnect(); };
  }, []);
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.revealed = 'true'; reveal.unobserve(entry.target); }
    }, { root, rootMargin: '0px 0px 80px 0px', threshold: .02 });
    root.querySelectorAll('.bp-project:not([data-revealed])').forEach(card => reveal.observe(card));
    return () => reveal.disconnect();
  }, [selectedSkill]);
  function jump(id: string) {
    setActiveSection(id);
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (id === 'overview') container.current?.scrollTo({ top: 0, behavior });
    else container.current?.querySelector<HTMLElement>(`#bp-${id}`)?.scrollIntoView({ behavior, block: 'start' });
  }
  async function copy() { try { await navigator.clipboard.writeText(profile.email); setCopied(true); setCopyFailed(false); } catch { setCopyFailed(true); } }
  return <div className="portfolio" ref={container}>
    <a className="bp-access-link" href="#bp-work">Go to selected work</a>
    <header className="bp-header"><div className="bp-reading-progress" aria-hidden="true"/><button className="bp-brand" onClick={() => jump('overview')} aria-label="Portfolio overview"><span className="bp-brand-mark">e<span>n</span><i>✳</i></span><span>EMIL NIGAY<small>DEVELOPER & WORLD BUILDER</small></span></button><nav aria-label="Portfolio navigation">{['overview', 'work', 'about'].map(id => <button key={id} onClick={() => jump(id)} aria-current={activeSection === id ? 'location' : undefined}>{id === 'work' ? 'Selected work' : id}</button>)}<button onClick={() => onOpen('resume')}>Résumé <Arrow diagonal/></button></nav><button className="bp-world-link" onClick={onWorld}><span>←</span> Back to world <i>3D</i></button></header>
    <main className="bp-main">
      <section className="bp-hero" id="bp-overview" aria-labelledby="bp-title"><div className="bp-hero-copy"><div className="bp-kicker"><span className="bp-status-light"/> OPEN TO REMOTE OPPORTUNITIES <span>/ SEOUL, KR</span></div><p className="bp-hello">FRONTEND ENGINEER. CREATIVE BUILDER.</p><h1 id="bp-title" aria-label="I make good things.">I MAKE<br/><GoodStamp/><br/>THINGS<span className="bp-title-period">.</span></h1><p className="bp-hero-description">I’m Emil, a frontend engineer based in Seoul.<br/>I turn complex ideas into useful digital experiences—with a little personality along the way.</p><div className="bp-hero-actions"><button className="bp-primary" onClick={() => jump('work')}>Follow the work <Arrow/></button><button className="bp-text-button" onClick={() => jump('contact')}>Let’s talk <Arrow diagonal/></button></div><div className="bp-hero-footnote"><span>SERIOUS ABOUT THE DETAILS.</span><span>PLAYFUL ABOUT THE POSSIBILITIES.</span></div></div><Blueprint onOpen={onOpen} selectedSkill={selectedSkill} onSkill={skill => setSelectedSkill(selectedSkill === skill ? null : skill)}/></section>
      <div className="bp-proof"><div><strong>4<span>+</span></strong><p>Years building<br/><b>production applications</b></p></div><div><strong>03</strong><p>Industries explored<br/><b>Education · Security · Commerce</b></p></div><div><strong>01</strong><p>Independent product<br/><b>Built across the entire stack</b></p></div><span className="bp-proof-note">IDEAS → INTERFACES → REAL PRODUCTS</span></div>
      <section className="bp-work" id="bp-work" aria-labelledby="bp-work-title"><aside className="bp-work-rail"><span className="bp-section-index">01 / SELECTED WORK</span><h2 id="bp-work-title">Real work.<br/><em>Good stories.</em></h2><p>A few things I’ve helped bring to life. Choose a skill to see it in practice.</p><button className={`bp-filter-all ${!selectedSkill ? 'active' : ''}`} onClick={() => setSelectedSkill(null)} aria-pressed={!selectedSkill}>All work <span>04</span></button><div className="bp-skill-filters" aria-label="Filter projects by skill">{skills.map(s => <button key={s.name} onClick={() => setSelectedSkill(selectedSkill === s.name ? null : s.name)} aria-pressed={s.name === selectedSkill}><span className="bp-filter-port"/>{s.name}<span>{s.projects.length}</span></button>)}</div><div className="bp-rail-note"><span>↳</span>These connections come from<br/>real project experience.</div></aside><div className="bp-modules"><div className="bp-work-count" role="status"><span>{selectedSkill ? `${selectedSkill} → ${visible.length} ${visible.length === 1 ? 'project' : 'projects'}` : 'FOUR PROJECTS. FOUR DIFFERENT CHALLENGES.'}</span>{selectedSkill && <button onClick={() => setSelectedSkill(null)}>Clear filter ×</button>}<span>{String(visible.length).padStart(2, '0')} MODULES</span></div>{visible.map(p => <ProjectModule key={p.id} project={p} selectedSkill={selectedSkill} onOpen={onOpen}/>)}<div className="bp-work-end"><span>✳</span><p>The common thread?<br/><strong>Making complicated things feel simple.</strong></p></div></div></section>
      <section className="bp-about" id="bp-about" aria-labelledby="bp-about-title"><div className="bp-about-copy"><span className="bp-section-index">02 / THE PERSON BEHIND THE PLANS</span><h2 id="bp-about-title">A builder.<br/>A curious human.<br/><em>Your next teammate?</em></h2><p>I’m Emil, a frontend developer based in Seoul. I work with React, Next.js, and TypeScript, connecting interfaces with the APIs and data that make them useful.</p><p>My commercial work spans tutoring, cybersecurity, and commerce. My own project, Rinae Korean, lets me build a complete product—from the learning experience to its database.</p><button className="bp-text-button" onClick={() => onOpen('about')}>A little more about me <Arrow diagonal/></button><div className="bp-about-location"><span className="bp-status-light"/> Seoul, South Korea <span>UTC +09:00</span></div></div><div className="bp-experience"><div className="bp-experience-heading"><span>THE PATH SO FAR</span><span>2021 → 2026</span></div>{projects.slice(1).map(p => <button key={p.id} onClick={() => onOpen(p.id)}><span className="bp-timeline-dot"/><span className="bp-job-date">{p.years}</span><span className="bp-job-name">{p.name}</span><span className="bp-job-role">{p.role}</span><Arrow diagonal/></button>)}<div className="bp-education"><span>2019 — 2023</span><strong>Bucheon University</strong><p>Bachelor of Computer Science</p></div><button className="bp-resume-link" onClick={() => onOpen('resume')}>View my résumé <Arrow diagonal/></button></div></section>
      <section className="bp-contact" id="bp-contact" aria-labelledby="bp-contact-title"><div><span className="bp-section-index">03 / NEXT CONNECTION</span><h2 id="bp-contact-title">Good things start<br/>with a <em>hello.</em><span>✳</span></h2><p>I’m open to remote frontend opportunities.<br/>Have a thoughtful product and a place on your team?</p></div><div className="bp-contact-links"><a className="bp-email" href={`mailto:${profile.email}`}>{profile.email}<Arrow diagonal/></a><div className="bp-contact-actions"><button onClick={copy}>{copied ? '✓ Email copied' : 'Copy email address'}</button><a href={profile.github} target="_blank" rel="noreferrer">GitHub <Arrow diagonal/></a><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Arrow diagonal/></a></div><span className="bp-copy-status" role="status">{copyFailed ? 'Please select and copy the email address above.' : copied ? 'Email copied to clipboard.' : ''}</span></div></section>
      <footer className="bp-footer"><span>© {new Date().getFullYear()} EMIL NIGAY</span><span>A little world. A bigger picture.</span><button onClick={onWorld}>Explore the world <Arrow diagonal/></button></footer>
    </main>
  </div>;
}
