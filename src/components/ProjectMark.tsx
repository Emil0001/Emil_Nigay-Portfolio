import type { ProjectId } from '../data';

export function ProjectMark({ id }: { id: ProjectId }) {
  if (id === 'rinae')
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M24 7c6-8 15 1 10 9 10-1 13 11 4 15 5 8-6 16-13 9-6 8-17 0-12-8C2 32 2 19 13 18 8 10 18 1 24 7Z"
          fill="currentColor"
        />
        <circle cx="24" cy="24" r="6" fill="#fff8df" />
      </svg>
    );
  if (id === 'fineteacher')
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="m8 13 16-7 16 7-16 8Z" fill="currentColor" />
        <path d="M12 21v14l12 7 12-7V21l-12 6Z" fill="currentColor" opacity=".65" />
      </svg>
    );
  if (id === 'wiki')
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="m24 5 16 6v13c0 9-7 15-16 20C15 39 8 33 8 24V11Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          d="m17 24 5 5 10-11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M9 15h30l-3 25H12Z" fill="currentColor" opacity=".8" />
      <path d="M17 17v-6a7 7 0 0 1 14 0v6" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M18 27h12" stroke="#fff7d8" strokeWidth="3" />
    </svg>
  );
}
