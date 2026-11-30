import { LanguageSwitch } from './components/LanguageSwitch';
import { useLanguage } from './i18n/LanguageProvider';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { profile, isPanelId } from './data';
import type { PanelId, ProjectId } from './data';
import { ProjectContent, AboutContent, ContactContent } from './Panels';
import { Arrow, Spark, CloseIcon } from './icons';
import type { WorldApi } from './World';
import Portfolio from './Portfolio';
import { ResumeContent } from './Resume';
const World = lazy(() => import('./World'));
type View = 'world' | 'portfolio';
const viewFromUrl = (): View =>
  new URLSearchParams(location.search).get('view') === 'portfolio' ? 'portfolio' : 'world';
export default function App() {
  const {
    t,
    content: { projects },
  } = useLanguage();

  const [view, setView] = useState<View>(viewFromUrl);
  const [worldActivated, setWorldActivated] = useState(() => viewFromUrl() === 'world');
  const [panel, setPanel] = useState<PanelId | null>(() =>
    isPanelId(location.hash.slice(1)) ? (location.hash.slice(1) as PanelId) : null,
  );
  const [room, setRoom] = useState<ProjectId | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [night, setNight] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [visited, setVisited] = useState<ProjectId[]>([]);
  const [collected, setCollected] = useState(0);
  const [sound, setSound] = useState(false);
  const [hint, setHint] = useState('Click a street to move. Enter a building to explore the work.');
  const [hintVisible, setHintVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const api = useRef<WorldApi | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const activeProject = projects.find((p) => p.id === panel);
  const currentRoom = projects.find((p) => p.id === room);
  function changeView(next: View) {
    if (next === 'portfolio') api.current?.leave();
    closePanel();
    setMapOpen(false);
    setView(next);
    if (next === 'world') setWorldActivated(true);
    const url = new URL(location.href);
    if (next === 'portfolio') url.searchParams.set('view', 'portfolio');
    else url.searchParams.delete('view');
    url.hash = '';
    history.pushState(null, '', url.pathname + url.search);
  }
  function openPanel(id: PanelId) {
    if (!dialog.current?.open) lastFocus.current = document.activeElement as HTMLElement;
    setPanel(id);
    history.replaceState(null, '', `#${id}`);
  }
  function closePanel() {
    setPanel(null);
    history.replaceState(null, '', location.pathname + location.search);
  }
  function enterRoom(id: ProjectId | null) {
    setRoom(id);
    if (id) {
      setVisited((v) => (v.includes(id) ? v : [...v, id]));
      setHint('Walk around the room. Click a screen to explore the project.');
    } else setHint('Your next project is a short walk away.');
    setHintVisible(true);
  }
  function goTo(id: ProjectId) {
    setMapOpen(false);
    setHintVisible(false);
    api.current?.stop();
    if (view === 'world')
      setVisited((current) => (current.includes(id) ? current : [...current, id]));
    openPanel(id);
    // A menu card disappears on selection. Restore focus to its persistent launcher.
    if (mapOpen) lastFocus.current = document.querySelector<HTMLElement>('.destinations-button');
  }
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      scroll.current?.scrollTo(0, 0);
    } else {
      dialog.current?.close();
      lastFocus.current?.focus();
    }
  }, [panel]);
  useEffect(() => {
    if (view !== 'world' || (!mapOpen && !failed)) return;
    const previous = document.activeElement as HTMLElement;
    const menu = menuRef.current;
    menu?.querySelector<HTMLElement>('button,a')?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !failed) {
        event.preventDefault();
        setMapOpen(false);
      }
      if (event.key !== 'Tab' || !menu) return;
      const items = [...menu.querySelectorAll<HTMLElement>('button,a[href]')];
      const first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', trap);
    return () => {
      window.removeEventListener('keydown', trap);
      previous?.focus();
    };
  }, [mapOpen, failed, view]);
  useEffect(() => {
    const hash = () => {
      const id = location.hash.slice(1);
      setPanel(isPanelId(id) ? id : null);
    };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(motion.matches);
    const pop = () => {
      const next = viewFromUrl();
      if (next === 'portfolio') api.current?.leave();
      setView(next);
      if (next === 'world') setWorldActivated(true);
      setMapOpen(false);
      hash();
    };
    addEventListener('hashchange', hash);
    addEventListener('popstate', pop);
    motion.addEventListener('change', change);
    return () => {
      removeEventListener('hashchange', hash);
      removeEventListener('popstate', pop);
      motion.removeEventListener('change', change);
    };
  }, []);
  useEffect(() => {
    document.title = t(
      view === 'portfolio' ? 'Emil Nigay — Project network' : 'Emil Nigay — Neon District',
    );
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
  }, [view, t]);
  return (
    <div
      className={`experience ${view === 'portfolio' ? 'portfolio-mode' : ''} ${night && view === 'world' ? 'evening' : ''} ${room && view === 'world' ? 'inside-room' : ''}`}
    >
      {view === 'portfolio' && <Portfolio onWorld={() => changeView('world')} onOpen={openPanel} />}
      {worldActivated && (
        <div className="world-view" hidden={view !== 'world'}>
          <a href="#destinations" className="skip-link" onClick={() => setMapOpen(true)}>
            {t('Go to projects')}
          </a>
          <main className="full-world" aria-label={t('Emil Nigay’s interactive portfolio world')}>
            {!failed && (
              <Suspense fallback={null}>
                <World
                  apiRef={api}
                  night={night}
                  reducedMotion={reducedMotion}
                  paused={view !== 'world' || !!panel || mapOpen}
                  onOpen={openPanel}
                  onReady={() => setReady(true)}
                  onError={() => {
                    setFailed(true);
                    setMapOpen(true);
                  }}
                  onRoomChange={enterRoom}
                  onCollect={(count) => {
                    setCollected(count);
                    setHint(
                      count === 5
                        ? 'All five signals connected. District network complete.'
                        : 'Signal connected. Find all five across the district.',
                    );
                    setHintVisible(true);
                  }}
                />
              </Suspense>
            )}
            <div className="atmosphere" aria-hidden="true" />
          </main>

          <header className="game-header">
            <button
              className="game-brand"
              onClick={() => {
                api.current?.leave();
                api.current?.reset();
              }}
              aria-label={t('Return to the district overview')}
            >
              <span className="brand-sigil">
                <Spark />
              </span>
              <span>
                {t('EMIL NIGAY')}
                <small>{t('FRONTEND ENGINEER / SEOUL')}</small>
              </span>
            </button>
            <div className="game-header-right">
              <LanguageSwitch />
              <span className="available-pill">
                <span className="status-dot" />
                {t('OPEN TO REMOTE WORK')}
              </span>
              <a
                className="view-portfolio-link"
                href="?view=portfolio"
                onClick={(event) => {
                  event.preventDefault();
                  changeView('portfolio');
                }}
              >
                {t('View portfolio')}
                <Arrow />
              </a>
              <button
                className="round-ui"
                onClick={() => openPanel('contact')}
                aria-label={t('Contact Emil')}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="14"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
              <button
                className="round-ui menu-button"
                onClick={() => setMapOpen(!mapOpen)}
                aria-label={t('Open destinations')}
                aria-expanded={mapOpen}
              >
                <span />
                <span />
              </button>
            </div>
          </header>

          {ready && !room && (
            <div className="world-title" aria-hidden="true">
              <span>{t('SEOUL / CREATIVE FREQUENCY 01')}</span>
              <h1>
                {t('NEON')}
                <br />
                <em>
                  {t('DISTRICT')}
                  <span>_</span>
                </em>
              </h1>
              <p>{t('Real projects. A different dimension.')}</p>
              <span className="title-coordinate">
                <i />
                {t('FOUR PROJECTS / ONE CONNECTED WORLD')}
              </span>
            </div>
          )}
          {room && currentRoom && (
            <div className="room-title">
              <button onClick={() => api.current?.leave()}>{t('← Back outside')}</button>
              <span>{t('YOU’RE EXPLORING')}</span>
              <h1>{currentRoom.name}</h1>
              <p>{currentRoom.place}</p>
              <button className="room-story" onClick={() => openPanel(room)}>
                {t('Read the project story')}
                <Arrow diagonal />
              </button>
            </div>
          )}

          <aside className="exploration-status" aria-label={t('Exploration progress')}>
            <div className="passport-icon">✳</div>
            <div>
              <strong>
                {String(visited.length).padStart(2, '0')}
                <span> / 04</span>
              </strong>
              <small>{t('PROJECTS EXPLORED')}</small>
            </div>
            <span className="status-divider" />
            <div className="spark-count">
              <span>✧</span> {collected}
              <small>{t('/ 5 signals')}</small>
            </div>
          </aside>

          {hintVisible && ready && !mapOpen && (
            <div className="world-hint" role="status">
              <span className="hint-icon">↗</span>
              <div>
                <p>{t(hint)}</p>
                {!room && visited.length === 0 && (
                  <a
                    className="quick-overview"
                    href="?view=portfolio"
                    onClick={(event) => {
                      event.preventDefault();
                      changeView('portfolio');
                    }}
                  >
                    {t('View a quick overview →')}
                  </a>
                )}
              </div>
              <button onClick={() => setHintVisible(false)} aria-label={t('Dismiss walking hint')}>
                <CloseIcon />
              </button>
            </div>
          )}
          <div className="world-toolbar" aria-label={t('World controls')}>
            <button aria-label={t('Zoom in')} onClick={() => api.current?.zoom(1)}>
              +
            </button>
            <button aria-label={t('Zoom out')} onClick={() => api.current?.zoom(-1)}>
              −
            </button>
            <span />
            <button aria-label={t('District overview')} onClick={() => api.current?.reset()}>
              ⌖
            </button>
            <button
              aria-label={night ? t('Switch to daytime') : t('Switch to evening')}
              onClick={() => setNight(!night)}
              aria-pressed={night}
            >
              {night ? '☾' : '☼'}
            </button>
            <button
              aria-label={sound ? t('Mute sound') : t('Enable sound')}
              aria-pressed={sound}
              onClick={() => setSound(api.current?.sound() ?? false)}
            >
              ♫
            </button>
          </div>

          <footer className="game-footer">
            <div className="movement-help">
              <span className="mouse-symbol" />
              <span>
                <b>{t('CLICK')}</b>
                {t('to walk')}
              </span>
              <i />
              <span>
                <b>{t('DRAG')}</b>
                {t('to orbit')}
              </span>
              <i />
              <span>
                <b>{t('WASD')}</b>
                {t('to wander')}
              </span>
            </div>
            <button className="destinations-button" onClick={() => setMapOpen(true)}>
              <span>⌘</span>
              {t('Destinations')}
              <span className="destination-key">04</span>
            </button>
            <button className="about-shortcut" onClick={() => openPanel('about')}>
              {t('Who made this place?')}
              <Arrow diagonal />
            </button>
          </footer>

          {!ready && !failed && (
            <div className="loading-world">
              <Spark />
              <span>{t('CONNECTING TO NEON DISTRICT')}</span>
              <h2>
                {t('A different world.')}
                <br />
                {t('The same real work.')}
              </h2>
              <div className="loading-line" />
            </div>
          )}

          {(mapOpen || failed) && (
            <section
              ref={menuRef}
              className="destination-menu"
              id="destinations"
              role="dialog"
              aria-modal="true"
              aria-label={t('Destinations')}
            >
              <div className="destination-sheet">
                <div className="destination-heading">
                  <div>
                    <span>{t('CHOOSE YOUR NEXT STOP')}</span>
                    <h2>{t('Where to?')}</h2>
                  </div>
                  {!failed && (
                    <button
                      className="round-ui"
                      onClick={() => setMapOpen(false)}
                      aria-label={t('Close destinations')}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
                {failed && (
                  <p className="fallback-message">
                    {t(
                      'The 3D world couldn’t load in this browser. You can still explore every project below.',
                    )}
                  </p>
                )}
                <div className="destination-grid">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      className="destination-card"
                      onClick={() => goTo(p.id)}
                      style={
                        { '--project-color': p.color, '--project-ink': p.ink } as CSSProperties
                      }
                    >
                      <span className="destination-number">
                        {p.number} {visited.includes(p.id) ? t(' / DISCOVERED') : ''}
                      </span>
                      <span className={`mini-building mini-${p.id}`}>
                        <i />
                        <b />
                        <em />
                      </span>
                      <strong>{p.name}</strong>
                      <small>{p.place}</small>
                      <span className="destination-action">
                        {t('Read project')} <Arrow />
                      </span>
                    </button>
                  ))}
                </div>
                <div className="destination-links">
                  <button
                    onClick={() => {
                      setMapOpen(false);
                      openPanel('about');
                    }}
                  >
                    {t('About Emil')}
                    <Arrow diagonal />
                  </button>
                  <button
                    onClick={() => {
                      setMapOpen(false);
                      openPanel('contact');
                    }}
                  >
                    {t('Let’s work together')}
                    <Arrow diagonal />
                  </button>
                  <a href={profile.github} target="_blank" rel="noreferrer">
                    {t('GitHub')}
                    <Arrow diagonal />
                  </a>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        className={`detail-dialog ${panel === 'resume' ? 'resume-dialog' : ''}`}
        aria-labelledby="panel-title"
        onCancel={(e) => {
          e.preventDefault();
          closePanel();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) closePanel();
        }}
      >
        <div className="dialog-shell">
          <div className="panel-nav">
            <button className="back-button" onClick={closePanel}>
              ← {view === 'portfolio' ? t('Back to portfolio') : t('Back to exploring')}
            </button>
            <span>
              {activeProject
                ? t('FIELD NOTES / {0}', { '0': activeProject.number })
                : panel === 'resume'
                  ? t('EXPERIENCE / RÉSUMÉ')
                  : t('THE HUMAN BEHIND THE WORLD')}
            </span>
            <LanguageSwitch />
            <button className="close-button" aria-label={t('Close panel')} onClick={closePanel}>
              <CloseIcon />
            </button>
          </div>
          <div className="panel-scroll" ref={scroll}>
            {activeProject ? (
              <ProjectContent key={activeProject.id} project={activeProject} />
            ) : panel === 'about' ? (
              <AboutContent />
            ) : panel === 'contact' ? (
              <ContactContent />
            ) : panel === 'resume' ? (
              <ResumeContent />
            ) : null}
            {activeProject && (
              <button
                className="next-project"
                onClick={() => {
                  closePanel();
                  goTo(projects[(projects.indexOf(activeProject) + 1) % projects.length].id);
                }}
              >
                <span>
                  {t('NEXT')} {t('PROJECT')}
                  <strong>
                    {projects[(projects.indexOf(activeProject) + 1) % projects.length].name}
                  </strong>
                </span>
                <Arrow />
              </button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
