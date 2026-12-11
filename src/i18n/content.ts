import { projects, projectNotes } from '../data.ts';
import type { Project, ProjectId } from '../data.ts';
import type { Language } from './language';

type KoreanProject = Pick<Project, 'place' | 'category' | 'role' | 'intro' | 'contributions'> & {
  images: { alt: string; caption: string }[];
};
const koreanProjects: Record<ProjectId, KoreanProject> = {
  rinae: {
    place: '학습 연구실',
    category: '개인 서비스 · 풀스택 개발',
    role: '개인 서비스 제작 및 풀스택 개발',
    intro:
      '러시아어권 학습자를 위한 한국어 학습 플랫폼입니다. 수업 콘텐츠, 연습 문제, 학습 진도 관리를 한곳에서 이용할 수 있도록 직접 개발했습니다.',
    contributions: [
      {
        title: '하나로 연결된 학습 경험',
        description:
          '수업 콘텐츠, 인터랙티브 연습 문제, 진도 관리 기능을 연결하여 한국어를 학습하는 흐름을 구현했습니다.',
      },
      {
        title: '프론트엔드부터 데이터베이스까지',
        description:
          'Next.js, PostgreSQL, Prisma를 활용해 사용자 화면과 데이터를 함께 다루는 풀스택 서비스를 개발했습니다.',
      },
      {
        title: '실제 학습자를 위한 서비스',
        description:
          '한글 학습, 온라인 강의, 개인 수업 및 TOPIK 준비를 러시아어로 소개하는 공개 플랫폼을 만들었습니다.',
      },
    ],
    images: [
      {
        alt: '러시아어 학습 콘텐츠와 한글 학습 활동이 표시된 Rinae Korean 홈페이지',
        caption: '한국어 학습을 시작하는 첫 화면.',
      },
    ],
  },
  fineteacher: {
    place: '교육 타워',
    category: '교육 · 프론트엔드 및 API 연동',
    role: '프론트엔드 웹 개발자',
    intro:
      '학생에게 맞는 선생님을 찾고, 자신의 강점을 이해하고, 다음 학습 단계를 선택할 수 있도록 돕는 온라인 과외 플랫폼입니다. 주요 학습 및 탐색 기능의 프론트엔드를 개발했습니다.',
    contributions: [
      {
        title: '선생님 탐색부터 수업 예약까지',
        description:
          '선생님 추천, 수업 일정 관리, 학생과 선생님 매칭 기능을 개발하고 GraphQL API와 연결했습니다.',
      },
      {
        title: '세 가지 검사로 찾는 진로 방향',
        description:
          '적성 및 진로 추천 서비스를 독립적으로 개발했습니다. 검사 진행 흐름, 점수 산출, 상태 관리와 전공 및 진로 추천 결과의 시각화를 구현했습니다.',
      },
      {
        title: '수업을 돕는 학습 도구',
        description:
          '난이도와 문제 유형을 선택하는 수학 문제 생성 기능, 학생과 선생님 이용 흐름, OpenAI 및 Gemini API 연동을 구현했습니다. GraphQL 리졸버 개발과 Apollo 캐시 최적화에도 참여했습니다.',
      },
    ],
    images: [
      {
        alt: 'FineTeacher 온라인 과외 플랫폼 홈페이지',
        caption: '과외 플랫폼과 선생님 탐색 화면.',
      },
      { alt: 'FineTeacher 진로 및 적성 검사 화면', caption: '적성과 진로를 알아보는 검사 서비스.' },
      {
        alt: 'FineTeacher 선생님 탐색 및 학습 도구 화면',
        caption: '학생과 선생님의 이용 흐름을 고려한 학습 도구.',
      },
      {
        alt: 'FineTeacher의 추가 서비스 화면',
        caption: '하나의 플랫폼 안에서 연결되는 서비스 기능.',
      },
    ],
  },
  wiki: {
    place: '데이터 보관소',
    category: '보안 · 프론트엔드 및 백엔드 개발',
    role: '프론트엔드 웹 개발자',
    intro:
      '복잡한 보안 정보를 이해하고 대응할 수 있도록 돕는 웹 취약점 진단 플랫폼입니다. 진단 요청부터 결과 확인까지 이어지는 사용자 화면을 개발했습니다.',
    contributions: [
      {
        title: '명확한 진단 요청 흐름',
        description:
          '진단 대상 URL을 입력하고 지속적으로 갱신되는 보안 점검 결과를 확인하는 프론트엔드 흐름을 구현했습니다.',
      },
      {
        title: '한눈에 이해하는 진단 결과',
        description:
          '위험도 표시, 취약점 안내, 상세 진단 결과와 Chart.js 대시보드를 개발하여 기술적인 결과를 이해하기 쉽게 전달했습니다.',
      },
      {
        title: 'Java 백엔드 개발 및 REST API 연동',
        description:
          'Java 백엔드 개발에 참여하고 REST API를 Vue.js 프론트엔드에 연동했습니다. 비동기 데이터 처리, 로딩 상태, 오류 처리 및 렌더링 성능을 개선했습니다.',
      },
    ],
    images: [
      {
        alt: 'Wiki Security 취약점 진단 결과 대시보드',
        caption: '보안 진단 결과와 위험도 시각화.',
      },
      { alt: 'Wiki Security 보안 점검 관리 화면', caption: '보안 점검 결과와 이력 조회.' },
    ],
  },
  glotr: {
    place: '나이트 마켓',
    category: '이커머스 · 프론트엔드 개발',
    role: '프론트엔드 개발자 · WebMediaGroup',
    intro:
      '우즈베키스탄의 전자제품 및 하드웨어 이커머스 플랫폼입니다. 다양한 상품을 탐색하고 구매할 수 있도록 주요 쇼핑 기능과 운영 관리 화면을 개발했습니다.',
    contributions: [
      {
        title: '상품 탐색부터 주문까지',
        description:
          '상품 목록과 상세 페이지, 장바구니 및 주문·결제 화면을 개발했습니다. 브랜드, 가격, 카테고리별 필터를 구현했습니다.',
      },
      {
        title: '더 빠른 첫 화면',
        description:
          'Next.js 서버 사이드 렌더링을 활용해 초기 페이지 성능과 SEO를 개선하고, 다양한 화면 크기에 대응하는 반응형 레이아웃을 구현했습니다.',
      },
      {
        title: '쇼핑몰 운영을 위한 화면과 구조',
        description:
          '상품 및 재고 관리 페이지를 개발했습니다. 컴포넌트와 폴더 구조를 정리하여 팀의 개발 및 유지보수 작업을 지원했습니다.',
      },
    ],
    images: [
      {
        alt: 'Glotr.uz 이커머스 홈페이지 및 상품 카테고리',
        caption: '다양한 상품을 쉽게 탐색하는 화면.',
      },
      { alt: 'Glotr.uz 상품 상세 및 구매 화면', caption: '상품 정보를 확인하고 구매하는 흐름.' },
    ],
  },
};
const koreanNotes: typeof projectNotes = {
  rinae: {
    kind: '개인 서비스',
    summary: '새로운 언어로 넓어지는 가능성.',
    built: [
      '수업 콘텐츠 및 인터랙티브 연습 문제',
      '학습 진도 관리',
      '데이터베이스 및 애플리케이션 구성',
    ],
    outcome: '독립 프로젝트로 학습 플랫폼을 개발하고 공개 서비스로 배포했습니다.',
  },
  fineteacher: {
    kind: '교육',
    summary: '맞는 선생님과 더 선명한 다음 단계.',
    built: ['선생님 탐색 및 수업 일정 관리', '진로 검사 및 결과 시각화', 'AI 기반 수학 문제 생성'],
    outcome: '주요 프론트엔드 기능을 개발하고 일부 백엔드 로직 구현에 참여했습니다.',
  },
  wiki: {
    kind: '보안',
    summary: '복잡한 진단 결과를 이해하기 쉽게.',
    built: [
      'URL 입력 및 실시간 진단 결과 조회',
      '위험도 표시 및 취약점 안내',
      '인터랙티브 보안 대시보드',
      'Java 백엔드 개발 참여',
    ],
    outcome: '진단 흐름, API 데이터와 결과 보고 화면을 연결했습니다.',
  },
  glotr: {
    kind: '이커머스',
    summary: '많은 상품을 더 쉽게 탐색하는 방법.',
    built: ['상품 목록, 필터 및 상세 페이지', '장바구니 및 주문·결제 화면', '상품 및 재고 관리'],
    outcome: '주요 쇼핑 기능을 개발하고 서버 렌더링을 활용해 SEO를 개선했습니다.',
  },
};

export function localizePeriod(period: string, language: Language): string {
  if (language === 'en') return period;
  if (period === 'Independent project') return '개인 프로젝트';
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return period.replace(/([A-Z][a-z]{2}) (\d{4})/g, (original, month: string, year: string) => {
    const index = months.indexOf(month);
    return index < 0 ? original : `${year}.${String(index + 1).padStart(2, '0')}`;
  });
}

export function localizedContent(language: Language) {
  const localized: Project[] =
    language === 'en'
      ? projects
      : projects.map((project) => {
          const copy = koreanProjects[project.id];
          return {
            ...project,
            ...copy,
            years: localizePeriod(project.years, language),
            images: project.images.map((image, index) => ({
              ...image,
              ...copy.images[index],
            })) as Project['images'],
          };
        });
  return {
    projects: localized,
    commercialProjects: localized.filter((project) => project.ownership === 'commercial'),
    projectNotes: language === 'en' ? projectNotes : koreanNotes,
  };
}
