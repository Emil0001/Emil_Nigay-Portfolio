export type ProjectId = 'rinae' | 'fineteacher' | 'wiki' | 'glotr';
export type PanelId = ProjectId | 'about' | 'contact' | 'resume';

export interface Project {
  id: ProjectId;
  number: string;
  name: string;
  place: string;
  category: string;
  color: string;
  ink: string;
  years: string;
  role: string;
  intro: string;
  tags: string[];
  contributions: { title: string; description: string }[];
  images: { src: string; alt: string; caption: string }[];
  url?: string;
}

export const profile = {
  name: 'Emil Nigay',
  email: 'emil.nigay@gmail.com',
  github: 'https://github.com/Emil0001',
  linkedin: 'https://www.linkedin.com/in/emil-nigay-1a58142b7/',
};

export const projects: Project[] = [
  {
    id: 'rinae', number: '01', name: 'Rinae Korean', place: 'The Rinae pavilion',
    category: 'PERSONAL PRODUCT · FULL STACK', color: '#d9ceff', ink: '#66548f',
    years: 'Independent project', role: 'Creator & full-stack developer',
    intro: 'A little curiosity can open up a whole new language. I built a Korean learning platform for Russian speakers, bringing lessons, exercises, and learning progress into one place.',
    tags: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma'],
    contributions: [
      { title: 'A complete learning experience', description: 'Connected lessons, interactive exercises, and progress tracking into a coherent experience for Korean learners.' },
      { title: 'Built across the stack', description: 'Created the application with Next.js, PostgreSQL, and Prisma, owning both the interface and the data behind it.' },
      { title: 'Made for real learners', description: 'The public platform introduces Hangul, online courses, individual lessons, and TOPIK preparation in Russian.' },
    ],
    images: [{ src: '/projects/rinae-home.png', alt: 'Rinae Korean homepage with Russian-language learning content and a Hangul activity', caption: 'A welcoming first step into learning Korean.' }],
    url: 'https://www.rinaekorean.com/',
  },
  {
    id: 'fineteacher', number: '02', name: 'FineTeacher', place: 'The idea studio',
    category: 'EDUCATION · FRONTEND & API INTEGRATION', color: '#ffc4ae', ink: '#a75239',
    years: 'Dec 2024 — Sep 2026', role: 'Frontend Web Developer',
    intro: 'Helping students find their teacher, understand their strengths, and take their next step. I developed core learning and discovery experiences for this online tutoring platform.',
    tags: ['Next.js', 'TypeScript', 'GraphQL', 'Apollo Client', 'Node.js'],
    contributions: [
      { title: 'From discovery to a booked lesson', description: 'Built teacher recommendations, class scheduling, and student–teacher matching flows, connecting the interface to GraphQL APIs.' },
      { title: 'Three tests, one clearer direction', description: 'Independently developed the aptitude and career recommendation service: test flows, scoring, state management, and visual results with major and career recommendations.' },
      { title: 'Tools that support teaching', description: 'Developed a math problem generator with difficulty and question-type controls, student and teacher flows, and OpenAI and Gemini API integrations. Also contributed to GraphQL resolvers and Apollo cache optimization.' },
    ],
    images: [
      { src: '/projects/fineteacher-1.webp', alt: 'FineTeacher tutoring platform homepage', caption: 'The tutoring platform and teacher discovery experience.' },
      { src: '/projects/fineteacher-2.webp', alt: 'FineTeacher career assessment interface', caption: 'Career exploration and aptitude assessments.' },
      { src: '/projects/fineteacher-more-1.webp', alt: 'FineTeacher teacher discovery or question generation interface', caption: 'Learning tools built around students and teachers.' },
      { src: '/projects/fineteacher-more-2.webp', alt: 'Additional FineTeacher product interface', caption: 'Connected product experiences within the FineTeacher platform.' },
    ],
  },
  {
    id: 'wiki', number: '03', name: 'Wiki Security', place: 'The lookout',
    category: 'CYBERSECURITY · FRONTEND', color: '#b9d9f6', ink: '#456b90',
    years: 'Jan 2024 — Dec 2024', role: 'Frontend Web Developer',
    intro: 'Making complex security information easier to act on. I built interfaces for a web vulnerability assessment platform, from starting a scan to understanding the results.',
    tags: ['Vue.js', 'Chart.js', 'REST APIs', 'JavaScript'],
    contributions: [
      { title: 'A clear scanning workflow', description: 'Developed the frontend flow for submitting URLs and following continuously updated security scan results.' },
      { title: 'Useful information at a glance', description: 'Built risk-level indicators, vulnerability guidance, detailed results, and a Chart.js dashboard to make technical findings easier to understand.' },
      { title: 'Handling the in-between states', description: 'Integrated backend APIs and improved asynchronous data handling, loading states, error handling, and rendering performance.' },
    ],
    images: [
      { src: '/projects/wiki-security-1.webp', alt: 'Wiki Security vulnerability scanner dashboard', caption: 'Security scan results and risk visualization.' },
      { src: '/projects/wiki-security-2.webp', alt: 'Wiki Security scanning platform interface', caption: 'Reviewing security scans and their history.' },
    ],
  },
  {
    id: 'glotr', number: '04', name: 'Glotr.uz', place: 'The little market',
    category: 'E-COMMERCE · FRONTEND', color: '#f7df98', ink: '#8d6b20',
    years: 'Jan 2021 — May 2022', role: 'Frontend Engineer · WebMediaGroup',
    intro: 'Turning a large catalog into an approachable shopping experience. I worked on core e-commerce features for a marketplace selling electronics and hardware in Uzbekistan.',
    tags: ['React', 'Next.js', 'SSR', 'Responsive design'],
    contributions: [
      { title: 'From browsing to checkout', description: 'Developed product listings, detail pages, cart and checkout experiences, with filters for brand, price, and category.' },
      { title: 'Faster first impressions', description: 'Used Next.js server-side rendering to improve initial page performance and SEO, alongside responsive layouts for different screen sizes.' },
      { title: 'Behind the storefront', description: 'Built product and inventory administration pages and refactored components and folder structure to support the team’s development workflow.' },
    ],
    images: [
      { src: '/projects/glotr-1.webp', alt: 'Glotr.uz marketplace homepage and product categories', caption: 'A large catalog, organized for discovery.' },
      { src: '/projects/glotr-2.webp', alt: 'Glotr.uz product details and purchasing interface', caption: 'The product detail and purchasing experience.' },
    ],
    url: 'https://glotr.uz/',
  },
];

export const isPanelId = (value: string): value is PanelId =>
  ['rinae', 'fineteacher', 'wiki', 'glotr', 'about', 'contact', 'resume'].includes(value);
