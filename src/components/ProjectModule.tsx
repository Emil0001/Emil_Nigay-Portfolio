import { useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { projectNotes as notes } from '../data';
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
        <span>{p.ownership === 'personal' ? 'PERSONAL PRODUCT' : 'COMMERCIAL WORK'}</span>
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
        aria-label={`View ${p.name} case study`}
      >
        <div className="bp-image-chrome">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>
            {p.url ? new URL(p.url).hostname.replace('www.', '') : p.name + ' / product view'}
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
          Explore the case study <Arrow diagonal />
        </span>
        <span className="bp-floating-cursor" aria-hidden="true">
          OPEN
          <Arrow diagonal />
        </span>
      </button>
      {p.images.length > 1 && (
        <div className="bp-inline-gallery" aria-label={`${p.name} screenshots`}>
          <p aria-live="polite">{picture.caption}</p>
          <span>
            {imageIndex + 1} / {p.images.length}
          </span>
          <button onClick={() => cycle(-1)} aria-label={`Previous ${p.name} screenshot`}>
            ←
          </button>
          <button onClick={() => cycle(1)} aria-label={`Next ${p.name} screenshot`}>
            →
          </button>
        </div>
      )}
      <div className="bp-project-details">
        <div className="bp-project-description">
          <p>{p.intro}</p>
          <div className="bp-built">
            <span className="bp-label">WHAT I BUILT</span>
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
            <dt>MY ROLE</dt>
            <dd>{p.role}</dd>
          </div>
          <div>
            <dt>WHEN</dt>
            <dd>{p.years}</dd>
          </div>
          <div>
            <dt>STACK</dt>
            <dd className="bp-stack">
              {p.tags.map((tag) => (
                <span key={tag} className={tag === selectedSkill ? 'selected' : ''}>
                  {tag}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </div>
      <div className="bp-project-bottom">
        <p>
          <span>DELIVERED</span>
          {n.outcome}
        </p>
        <div>
          <button onClick={() => onOpen(p.id)}>
            Case study <Arrow diagonal />
          </button>
          {p.url && (
            <a href={p.url} target="_blank" rel="noreferrer">
              Live website <Arrow diagonal />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
