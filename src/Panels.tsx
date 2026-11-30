import { useState } from 'react';
import { profile, commercialProjects } from './data';
import type { Project } from './data';
import { Arrow, Spark } from './icons';

export function ProjectContent({ project }: { project: Project }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const picture = project.images[selectedImage];
  return (
    <>
      <div className="project-cover" style={{ background: project.color }}>
        <div className="project-cover-heading">
          <span>{project.place}</span>
          <span>PROJECT / {project.number}</span>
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
              <p>Explore the project details below.</p>
            </div>
          ) : (
            <img src={picture.src} alt={picture.alt} onError={() => setImageFailed(true)} />
          )}
        </div>
      </div>
      {project.images.length > 1 && (
        <div className="gallery-tabs" aria-label="Project screenshots">
          {project.images.map((img, i) => (
            <button
              key={img.src}
              onClick={() => {
                setSelectedImage(i);
                setImageFailed(false);
              }}
              aria-pressed={i === selectedImage}
              aria-label={`View screenshot ${i + 1}`}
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
            <span>MY ROLE</span>
            <p>{project.role}</p>
          </div>
          <div>
            <span>WHEN</span>
            <p>{project.years}</p>
          </div>
        </div>
        <div className="tags">
          {project.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <h3 className="section-label">What I brought to the project</h3>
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
              Visit live website <Arrow diagonal />
            </a>
          )}
          <a href={`mailto:${profile.email}`} className="text-link">
            Let’s talk about this project <Arrow />
          </a>
        </div>
      </div>
    </>
  );
}

export function AboutContent() {
  return (
    <div className="panel-body about-content">
      <div className="about-art">
        <div className="about-monogram">
          en<span>✳</span>
        </div>
        <span className="about-stamp">
          A DEVELOPER.
          <br />A CURIOUS HUMAN.
        </span>
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
      </div>
      <p className="eyebrow">THE HUMAN BEHIND THE WORLD</p>
      <h2 id="panel-title">
        Hi, I’m Emil<span className="title-period">.</span>
      </h2>
      <p className="project-intro">
        A frontend developer based in Seoul, with full-stack curiosity and a soft spot for making
        complicated things feel simple.
      </p>
      <p>
        I build production applications with React, Next.js, and TypeScript. My work spans
        education, cybersecurity, and e-commerce—from helping students find the right teacher to
        making security scan results easier to understand.
      </p>
      <p>
        I also created Rinae Korean, a full-stack learning platform for Russian speakers. Building
        my own product lets me connect the details of an interface with everything that makes it
        work underneath.
      </p>
      <div className="about-facts">
        <div>
          <strong>4+</strong>
          <span>years of commercial experience</span>
        </div>
        <div>
          <strong>Seoul</strong>
          <span>based here, open to remote work</span>
        </div>
      </div>
      <h3 className="section-label">My everyday toolkit</h3>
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
      <h3 className="section-label">A few stops along the way</h3>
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
          <h3>Bucheon University</h3>
          <p>Bachelor of Computer Science</p>
        </div>
      </div>
      <div className="language-note">
        Russian · native &nbsp; / &nbsp; English · business conversation &nbsp; / &nbsp; Korean ·
        TOPIK 4
      </div>
      <a className="button dark" href={`mailto:${profile.email}`}>
        Let’s make something good <Arrow diagonal />
      </a>
    </div>
  );
}

export function ContactContent() {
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
      <p className="eyebrow">GOOD THINGS START WITH A HELLO</p>
      <h2 id="panel-title">
        Have a place
        <br />
        for me on
        <br />
        your team<span className="title-period">?</span>
      </h2>
      <p className="project-intro">
        I’m open to remote frontend opportunities and thoughtful products worth building together.
      </p>
      <a className="contact-email" href={`mailto:${profile.email}`}>
        {profile.email}
        <Arrow diagonal />
      </a>
      <button className="copy-button" onClick={copyEmail}>
        {copied ? '✓ Email copied' : 'Copy email address'}
      </button>
      <span className="sr-only" role="status">
        {copied ? 'Email copied to clipboard' : ''}
      </span>
      {copyError && <p role="status">Please select and copy the email address above.</p>}
      <div className="contact-socials">
        <a href={profile.github} target="_blank" rel="noreferrer">
          GitHub <Arrow diagonal />
        </a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          LinkedIn <Arrow diagonal />
        </a>
      </div>
      <div className="contact-location">
        <span className="status-dot" /> Seoul, South Korea · UTC+9
      </div>
    </div>
  );
}
