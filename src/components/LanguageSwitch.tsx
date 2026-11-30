import { useLanguage } from '../i18n/LanguageProvider';

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="language-switch" role="group" aria-label="Language / 언어">
      <button
        type="button"
        lang="ko"
        onClick={() => setLanguage('ko')}
        aria-label="한국어로 보기"
        aria-pressed={language === 'ko'}
      >
        KOR
      </button>
      <button
        type="button"
        lang="en"
        onClick={() => setLanguage('en')}
        aria-label="View in English"
        aria-pressed={language === 'en'}
      >
        ENG
      </button>
    </div>
  );
}
