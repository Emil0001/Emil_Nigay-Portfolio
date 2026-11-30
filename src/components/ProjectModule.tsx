import { useLanguage } from '../i18n/LanguageProvider';
import { useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { PanelId, Project } from '../data';
import { Arrow } from '../icons';
import { ProjectMark } from './ProjectMark';
export function ProjectModule({
  project: p,
  selectedSkill,
  onOpen,
}: {
  project: Project;
  selectedSkill: string | null;
  onOpen: (id: PanelId) => void;
}) {
  const {
    t,
    content: { projectNotes: notes },
  } = useLanguage();

  const n = notes[p.id];
  const [imageIndex, setImageIndex] = useState(0);
  const picture = p.images[imageIndex];
  function cycle(direction: number) {
    setImageIndex((index) => (index + direction + p.images.length) % p.images.length);
  }
  function cursor(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      delete event.currentTarget.dataset.cursor;
      return;
    }
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--cursor-x', `${event.clientX - r.left}px`);
    event.currentTarget.style.setProperty('--cursor-y', `${event.clientY - r.top}px`);
    event.currentTarget.dataset.cursor = 'true';
  }
  return (
    <article
      className={`bp-project bp-project-${p.id}`}
      style={{ '--project-ink': p.ink, '--project-color': p.color } as CSSProperties}
      aria-labelledby={`bp-project-${p.id}`}
    >
      <div className="bp-module-bar">
        <span>
          <i />
          {p.number} / {n.kind}
        </span>
        <span>{p.ownership === 'personal' ? t('PERSONAL PRODUCT') : t('COMMERCIAL WORK')}</span>
      </div>
      <div className="bp-project-intro">
        <div>
          <h3 id={`bp-project-${p.id}`}>
            {p.name}
            <span>↗</span>
          </h3>
          <p>{n.summary}</p>
        </div>
        <span className="bp-project-mark">
          <ProjectMark id={p.id} />
        </span>
      </div>
      <button
        className="bp-project-image"
        onClick={() => onOpen(p.id)}
        onPointerMove={cursor}
        onPointerLeave={(event) => {
          delete event.currentTarget.dataset.cursor;
        }}
        onKeyDown={(event) => {
          if (p.images.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
            event.preventDefault();
            cycle(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
        aria-label={t('View {0} case study', { '0': p.name })}
      >
        <div className="bp-image-chrome">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>
            {p.url ? new URL(p.url).hostname.replace('www.', '') : p.name + t(' / product view')}
          </span>
          <span>↗</span>
        </div>
        <img
          key={picture.src}
          src={picture.src}
          alt={picture.alt}
          loading={p.id === 'rinae' ? 'eager' : 'lazy'}
        />
        <span className="bp-image-action">
          {t('Explore the case study')}
          <Arrow diagonal />
        </span>
        <span className="bp-floating-cursor" aria-hidden="true">
          {t('OPEN')}
          <Arrow diagonal />
        </span>
      </button>
      {p.images.length > 1 && (
        <div className="bp-inline-gallery" aria-label={t('{0} screenshots', { '0': p.name })}>
          <p aria-live="polite">{picture.caption}</p>
          <span>
            {imageIndex + 1} / {p.images.length}
          </span>
          <button
            onClick={() => cycle(-1)}
            aria-label={t('Previous {0} screenshot', { '0': p.name })}
          >
            ←
          </button>
          <button onClick={() => cycle(1)} aria-label={t('Next {0} screenshot', { '0': p.name })}>
            →
          </button>
        </div>
      )}
      <div className="bp-project-details">
        <div className="bp-project-description">
          <p>{p.intro}</p>
          <div className="bp-built">
            <span className="bp-label">{t('WHAT I BUILT')}</span>
            {n.built.map((item) => (
              <span key={item}>
                <i>↳</i>
                {item}
              </span>
            ))}
          </div>
        </div>
        <dl>
          <div>
            <dt>{t('MY ROLE')}</dt>
            <dd>{p.role}</dd>
          </div>
          <div>
            <dt>{t('WHEN')}</dt>
            <dd>{p.years}</dd>
          </div>
          <div>
            <dt>{t('STACK')}</dt>
            <dd className="bp-stack">
              {p.tags.map((tag) => (
                <span key={t(tag)} className={tag === selectedSkill ? 'selected' : ''}>
                  {t(tag)}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </div>
      <div className="bp-project-bottom">
        <p>
          <span>{t('DELIVERED')}</span>
          {n.outcome}
        </p>
        <div>
          <button onClick={() => onOpen(p.id)}>
            {t('Case study')}
            <Arrow diagonal />
          </button>
          {p.url && (
            <a href={p.url} target="_blank" rel="noreferrer">
              {t('Live website')}
              <Arrow diagonal />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
