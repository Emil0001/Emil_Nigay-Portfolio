import { useLanguage } from './i18n/LanguageProvider';
import { useState } from 'react';
import { profile } from './data';
import type { Project } from './data';
import { Arrow, Spark } from './icons';
export function ProjectContent({ project }: { project: Project }) {
  const { t } = useLanguage();
  const [selectedImage, setSelectedImage] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const picture = project.images[selectedImage];
  return (
    <>
      <div className="project-cover" style={{ background: project.color }}>
        <div className="project-cover-heading">
          <span>{project.place}</span>
          <span>
            {t('PROJECT /')}
            {project.number}
          </span>
        </div>
        <div className="browser-frame">
          <div className="browser-chrome">
            <i />
            <i />
            <i />
            <span>{project.name}</span>
          </div>
          {imageFailed ? (
            <div className="image-placeholder">
              <Spark />
              <span>{project.name}</span>
              <p>{t('Explore the project details below.')}</p>
            </div>
          ) : (
            <img src={picture.src} alt={picture.alt} onError={() => setImageFailed(true)} />
          )}
        </div>
      </div>
      {project.images.length > 1 && (
        <div className="gallery-tabs" aria-label={t('Project screenshots')}>
          {project.images.map((img, i) => (
            <button
              key={img.src}
              onClick={() => {
                setSelectedImage(i);
                setImageFailed(false);
              }}
              aria-pressed={i === selectedImage}
              aria-label={t('View screenshot {0}', { '0': i + 1 })}
            >
              <img src={img.src} alt="" />
              <span>{String(i + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
      )}
      <div className="panel-body">
        <p className="eyebrow" style={{ color: project.ink }}>
          {project.category}
        </p>
        <h2 id="panel-title">
          {project.name}
          <span className="title-period">.</span>
        </h2>
        <p className="project-intro">{project.intro}</p>
        <div className="project-meta">
          <div>
            <span>{t('MY ROLE')}</span>
            <p>{project.role}</p>
          </div>
          <div>
            <span>{t('WHEN')}</span>
            <p>{project.years}</p>
          </div>
        </div>
        <div className="tags">
          {project.tags.map((tag) => (
            <span key={t(tag)}>{t(tag)}</span>
          ))}
        </div>
        <h3 className="section-label">{t('What I brought to the project')}</h3>
        <div className="contributions">
          {project.contributions.map((item, i) => (
            <div key={item.title}>
              <span className="contribution-number">0{i + 1}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="project-links">
          {project.url && (
            <a href={project.url} target="_blank" rel="noreferrer" className="button dark">
              {t('Visit live website')}
              <Arrow diagonal />
            </a>
          )}
          <a href={`mailto:${profile.email}`} className="text-link">
            {t('Let’s talk about this project')}
            <Arrow />
          </a>
        </div>
      </div>
    </>
  );
}
export function AboutContent() {
  const {
    t,
    content: { commercialProjects },
  } = useLanguage();
  return (
    <div className="panel-body about-content">
      <div className="about-art">
        <div className="about-monogram">
          {t('en')}
          <span>✳</span>
        </div>
        <span className="about-stamp">
          {t('A DEVELOPER.')}
          <br />
          {t('A CURIOUS HUMAN.')}
        </span>
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
      </div>
      <p className="eyebrow">{t('THE HUMAN BEHIND THE WORLD')}</p>
      <h2 id="panel-title">
        {t('Hi, I’m Emil')}
        <span className="title-period">.</span>
      </h2>
      <p className="project-intro">
        {t(
          'A frontend developer based in Seoul, with full-stack curiosity and a soft spot for making complicated things feel simple.',
        )}
      </p>
      <p>
        {t(
          'I build production applications with React, Next.js, and TypeScript. My work spans education, cybersecurity, and e-commerce—from helping students find the right teacher to making security scan results easier to understand.',
        )}
      </p>
      <p>
        {t(
          'I also created Rinae Korean, a full-stack learning platform for Russian speakers. Building my own product lets me connect the details of an interface with everything that makes it work underneath.',
        )}
      </p>
      <div className="about-facts">
        <div>
          <strong>4+</strong>
          <span>{t('years of commercial experience')}</span>
        </div>
        <div>
          <strong>{t('Seoul')}</strong>
          <span>{t('based here, open to remote work')}</span>
        </div>
      </div>
      <h3 className="section-label">{t('My everyday toolkit')}</h3>
      <div className="tags">
        {[
          'React',
          'Next.js',
          'TypeScript',
          'GraphQL',
          'Apollo Client',
          'Vue.js',
          'Node.js',
          'PostgreSQL',
          'Prisma',
          'Tailwind CSS',
          'Git',
        ].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <h3 className="section-label">{t('A few stops along the way')}</h3>
      <div className="timeline">
        {commercialProjects.map((p) => (
          <div key={p.id}>
            <span>{p.years}</span>
            <h3>{p.name}</h3>
            <p>{p.role}</p>
          </div>
        ))}
        <div>
          <span>2019 — 2023</span>
          <h3>{t('Bucheon University')}</h3>
          <p>{t('Bachelor of Computer Science')}</p>
        </div>
      </div>
      <div className="language-note">
        {t(
          'Russian · native &nbsp; / &nbsp; English · business conversation &nbsp; / &nbsp; Korean · TOPIK 4',
        )}
      </div>
      <a className="button dark" href={`mailto:${profile.email}`}>
        {t('Let’s make something good')}
        <Arrow diagonal />
      </a>
    </div>
  );
}
export function ContactContent() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }
  return (
    <div className="panel-body contact-content">
      <div className="contact-flower">
        <Spark />
      </div>
      <p className="eyebrow">{t('GOOD THINGS START WITH A HELLO')}</p>
      <h2 id="panel-title">
        {t('Have a place')}
        <br />
        {t('for me on')}
        <br />
        {t('your team')}
        <span className="title-period">?</span>
      </h2>
      <p className="project-intro">
        {t(
          'I’m open to remote frontend opportunities and thoughtful products worth building together.',
        )}
      </p>
      <a className="contact-email" href={`mailto:${profile.email}`}>
        {profile.email}
        <Arrow diagonal />
      </a>
      <button className="copy-button" onClick={copyEmail}>
        {copied ? t('✓ Email copied') : t('Copy email address')}
      </button>
      <span className="sr-only" role="status">
        {copied ? t('Email copied to clipboard') : ''}
      </span>
      {copyError && <p role="status">{t('Please select and copy the email address above.')}</p>}
      <div className="contact-socials">
        <a href={profile.github} target="_blank" rel="noreferrer">
          {t('GitHub')}
          <Arrow diagonal />
        </a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          {t('LinkedIn')}
          <Arrow diagonal />
        </a>
      </div>
      <div className="contact-location">
        <span className="status-dot" />
        {t('Seoul, South Korea · UTC+9')}
      </div>
    </div>
  );
}
