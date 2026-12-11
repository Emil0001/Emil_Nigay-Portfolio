import { useLanguage } from './i18n/LanguageProvider';
import { profile } from './data';
import { Arrow } from './icons';
import './resume.css';
export function ResumeContent() {
  const {
    t,
    content: { projects, commercialProjects },
  } = useLanguage();

  return (
    <div className="resume-content">
      <div className="resume-actions">
        <span>{t('THE EXPERIENCE, AT A GLANCE')}</span>
        <button onClick={() => window.print()}>
          {t('Print / save as PDF')}
          <Arrow diagonal />
        </button>
      </div>
      <header className="resume-header">
        <h2 id="panel-title">{t('Emil Nigay')}</h2>
        <p>{t('Frontend Engineer · React, Next.js, TypeScript, GraphQL')}</p>
        <div>
          <span>{t('Seoul, South Korea · Open to remote opportunities')}</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.github} target="_blank" rel="noreferrer">
            {t('GitHub ↗')}
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            {t('LinkedIn ↗')}
          </a>
        </div>
      </header>
      <section>
        <h3>{t('Profile')}</h3>
        <p>
          {t(
            'Frontend engineer with 4+ years of commercial experience building production applications across education, cybersecurity, and e-commerce. Experienced with React, Next.js, TypeScript, GraphQL, Apollo Client, REST APIs, and complex user flows. Creator of a full-stack Korean learning platform using Next.js, PostgreSQL, and Prisma.',
          )}
        </p>
      </section>
      <section>
        <h3>{t('Experience')}</h3>
        {commercialProjects.map((p) => (
          <article className="resume-job" key={p.id}>
            <div>
              <h4>{p.name === 'Glotr.uz' ? t('WebMediaGroup · Glotr.uz') : p.name}</h4>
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
        <h3>{t('Independent product')}</h3>
        <article className="resume-job">
          <div>
            <h4>{t('Rinae Korean')}</h4>
            <a href={projects[0].url} target="_blank" rel="noreferrer">
              {t('rinaekorean.com ↗')}
            </a>
          </div>
          <p className="resume-role">{t('Creator & full-stack developer')}</p>
          <p>
            {t(
              'Korean learning platform for Russian speakers. Built lessons, interactive exercises, and progress tracking with Next.js, TypeScript, PostgreSQL, and Prisma.',
            )}
          </p>
        </article>
      </section>
      <section>
        <h3>{t('Technical skills')}</h3>
        <p>
          {t(
            'React · Next.js · TypeScript · JavaScript · Vue.js · Java · GraphQL · Apollo Client · REST APIs · Node.js · NestJS · PostgreSQL · Prisma · Tailwind CSS · Styled Components · Chart.js · OpenAI & Gemini API integration · SSR · SEO · Git · Docker',
          )}
        </p>
      </section>
      <section>
        <h3>{t('Education')}</h3>
        <article className="resume-job">
          <div>
            <h4>{t('Bucheon University')}</h4>
            <span>2019 — 2023</span>
          </div>
          <p>{t('Bachelor of Computer Science')}</p>
        </article>
      </section>
    </div>
  );
}
