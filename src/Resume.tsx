import { profile, projects, commercialProjects } from './data';
import { Arrow } from './icons';
import './resume.css';

export function ResumeContent() {
  return (
    <div className="resume-content">
      <div className="resume-actions">
        <span>THE EXPERIENCE, AT A GLANCE</span>
        <button onClick={() => window.print()}>
          Print / save as PDF <Arrow diagonal />
        </button>
      </div>
      <header className="resume-header">
        <h2 id="panel-title">Emil Nigay</h2>
        <p>Frontend Engineer · React, Next.js, TypeScript, GraphQL</p>
        <div>
          <span>Seoul, South Korea · Open to remote opportunities</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.github} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn ↗
          </a>
        </div>
      </header>
      <section>
        <h3>Profile</h3>
        <p>
          Frontend engineer with 4+ years of commercial experience building production applications
          across education, cybersecurity, and e-commerce. Experienced with React, Next.js,
          TypeScript, GraphQL, Apollo Client, REST APIs, and complex user flows. Creator of a
          full-stack Korean learning platform using Next.js, PostgreSQL, and Prisma.
        </p>
      </section>
      <section>
        <h3>Experience</h3>
        {commercialProjects.map((p) => (
          <article className="resume-job" key={p.id}>
            <div>
              <h4>{p.name === 'Glotr.uz' ? 'WebMediaGroup · Glotr.uz' : p.name}</h4>
              <span>{p.years}</span>
            </div>
            <p className="resume-role">{p.role}</p>
            <ul>
              {p.contributions.map((c) => (
                <li key={c.title}>{c.description}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section>
        <h3>Independent product</h3>
        <article className="resume-job">
          <div>
            <h4>Rinae Korean</h4>
            <a href={projects[0].url} target="_blank" rel="noreferrer">
              rinaekorean.com ↗
            </a>
          </div>
          <p className="resume-role">Creator & full-stack developer</p>
          <p>
            Korean learning platform for Russian speakers. Built lessons, interactive exercises, and
            progress tracking with Next.js, TypeScript, PostgreSQL, and Prisma.
          </p>
        </article>
      </section>
      <section>
        <h3>Technical skills</h3>
        <p>
          React · Next.js · TypeScript · JavaScript · Vue.js · GraphQL · Apollo Client · REST APIs ·
          Node.js · NestJS · PostgreSQL · Prisma · Tailwind CSS · Styled Components · Chart.js ·
          OpenAI & Gemini API integration · SSR · SEO · Git · Docker
        </p>
      </section>
      <section>
        <h3>Education</h3>
        <article className="resume-job">
          <div>
            <h4>Bucheon University</h4>
            <span>2019 — 2023</span>
          </div>
          <p>Bachelor of Computer Science</p>
        </article>
      </section>
    </div>
  );
}
