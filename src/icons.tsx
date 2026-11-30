export const Arrow = ({ diagonal = false }: { diagonal?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
export const Spark = () => (
  <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
    <path d="m24 1 4.9 14.5L43 10l-8.3 12.3L47 30l-15-1 1 16-9-13-9 13 1-16-15 1 12.3-7.7L5 10l14.1 5.5Z" />
  </svg>
);
export const CloseIcon = () => (
  <svg className="close-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="M5 5 19 19M19 5 5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
