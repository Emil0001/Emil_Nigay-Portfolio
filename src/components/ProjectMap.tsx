import { useLanguage } from '../i18n/LanguageProvider';
import { useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { projectSkills as skills } from '../data';
import type { PanelId, ProjectId } from '../data';
import { Arrow } from '../icons';
import { ProjectMark } from './ProjectMark';
export function ProjectMap({
  onOpen,
  selectedSkill,
  onSkill,
}: {
  onOpen: (id: PanelId) => void;
  selectedSkill: string | null;
  onSkill: (skill: string) => void;
}) {
  const {
    t,
    content: { projects },
  } = useLanguage();

  const [active, setActive] = useState<ProjectId | null>(null);
  const filter = skills.find((s) => s.name === selectedSkill);
  const preview = projects.find((p) => p.id === active);
  const positions: Record<ProjectId, [number, number]> = {
    rinae: [23, 20],
    fineteacher: [77, 20],
    wiki: [23, 78],
    glotr: [77, 78],
  };
  const connections: Record<ProjectId, string> = {
    rinae: 'M280 210C220 210 224 84 128 84',
    fineteacher: 'M280 210C350 210 334 84 432 84',
    wiki: 'M280 210C209 210 230 328 128 328',
    glotr: 'M280 210C350 210 340 328 432 328',
  };
  function tilt(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      '--map-tilt-y',
      `${((event.clientX - r.left) / r.width - 0.5) * 3}deg`,
    );
    event.currentTarget.style.setProperty(
      '--map-tilt-x',
      `${-((event.clientY - r.top) / r.height - 0.5) * 3}deg`,
    );
  }
  function settle(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty('--map-tilt-x', '0deg');
    event.currentTarget.style.setProperty('--map-tilt-y', '0deg');
    if (
      !event.currentTarget.contains(document.activeElement) &&
      !document.querySelector('dialog[open]')
    )
      setActive(null);
  }
  return (
    <div className="bp-map-shell">
      <div
        className="bp-diagram bp-map"
        aria-label={t('Interactive map of Emil’s projects')}
        onPointerMove={tilt}
        onPointerLeave={settle}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next && !event.currentTarget.contains(next) && !next.closest('dialog'))
            setActive(null);
        }}
      >
        <div className="bp-diagram-caption">
          <span>{t('PROJECT NETWORK / 01')}</span>
          <span>{active ? t('PREVIEW ONLINE ↙') : t('PICK A PROJECT ↗')}</span>
        </div>
        <svg className="bp-wires" viewBox="0 0 560 420" aria-hidden="true">
          {projects.map((p) => (
            <path
              key={p.id}
              data-project={p.id}
              className={
                active === p.id ? 'active' : filter?.projects.includes(p.id) ? 'connected' : ''
              }
              d={connections[p.id]}
            />
          ))}
        </svg>
        <div className={`bp-center-node ${preview ? 'is-preview' : ''}`}>
          {preview ? (
            <button
              className="bp-live-preview"
              aria-label={t('Preview {0} case study', { '0': preview.name })}
              onClick={() => onOpen(preview.id)}
            >
              <img src={preview.images[0].src} alt="" />
              <strong>{preview.name}</strong>
              <small>{preview.tags.slice(0, 2).join(' · ')}</small>
              <span>{t('Take a closer look ↗')}</span>
            </button>
          ) : (
            <>
              <div className="bp-monogram">
                {t('e')}
                <span>{t('n')}</span>
                <i aria-hidden="true">✳</i>
              </div>
              <strong>{t('EMIL NIGAY')}</strong>
              <small>
                {t('Frontend engineer.')}
                <br />
                {t('Full-stack curiosity.')}
              </small>
              <span className="bp-node-coordinate">{t('SEOUL → EVERYWHERE')}</span>
            </>
          )}
        </div>
        {projects.map((p) => (
          <button
            key={p.id}
            className={`bp-project-node bp-node-${p.id}`}
            data-related={filter ? String(filter.projects.includes(p.id)) : undefined}
            aria-label={t('Open {0} case study', { '0': p.name })}
            style={
              {
                '--node-x': `${positions[p.id][0]}%`,
                '--node-y': `${positions[p.id][1]}%`,
                '--project-ink': p.ink,
                '--project-color': p.color,
              } as CSSProperties
            }
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setActive(p.id);
            }}
            onFocus={() => setActive(p.id)}
            onClick={() => onOpen(p.id)}
          >
            <span className="bp-node-symbol">
              <ProjectMark id={p.id} />
            </span>
            <strong>{p.name}</strong>
            <small>{p.tags[0]}</small>
            <span className="bp-node-open">
              <Arrow diagonal />
            </span>
          </button>
        ))}
        <span className="bp-diagram-note">
          {t('Four live connections.')}
          <br />
          <em>{t('One creative engineer.')}</em>
        </span>
        <span className="bp-map-star" aria-hidden="true">
          ✳
        </span>
      </div>
      <div className="bp-map-tools">
        <span>{t('Try a connection')}</span>
        <div aria-label={t('Highlight project connections by skill')}>
          {['React', 'Next.js', 'TypeScript', 'GraphQL', 'Vue.js', 'PostgreSQL'].map((skill) => (
            <button
              key={skill}
              aria-pressed={selectedSkill === skill}
              onClick={() => {
                setActive(null);
                onSkill(skill);
              }}
            >
              {skill}
            </button>
          ))}
        </div>
        <p role="status">
          {filter
            ? t('{0} connects to {1} {2}. The work below follows your selection.', {
                '0': filter.name,
                '1': filter.projects.length,
                '2': filter.projects.length === 1 ? t('project') : t('projects'),
              })
            : t('Hover or focus a project to peek inside.')}
        </p>
      </div>
    </div>
  );
}
