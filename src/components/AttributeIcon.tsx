import type { PrimaryAttribute } from '../types/builds';

interface AttributeIconProps {
  attr: PrimaryAttribute;
  className?: string;
}

export function AttributeIcon({ attr, className = 'w-3.5 h-3.5' }: AttributeIconProps) {
  if (attr === 'str') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#F06454" fillOpacity="0.2" stroke="#F06454" strokeWidth="1.8" />
        <path d="M12 6L17 11L15 17H9L7 11L12 6Z" fill="#F06454" />
      </svg>
    );
  }

  if (attr === 'agi') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#4ADE80" fillOpacity="0.2" stroke="#4ADE80" strokeWidth="1.8" />
        <path d="M7 16L17 7L14 17L11 13L7 16Z" fill="#4ADE80" />
      </svg>
    );
  }

  if (attr === 'int') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#38BDF8" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.8" />
        <path d="M12 5.5L17.5 12L12 18.5L6.5 12L12 5.5Z" fill="#38BDF8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#E5B552" fillOpacity="0.2" stroke="#E5B552" strokeWidth="1.8" />
      <circle cx="12" cy="8.2" r="2.3" fill="#F06454" />
      <circle cx="8.7" cy="14.2" r="2.3" fill="#4ADE80" />
      <circle cx="15.3" cy="14.2" r="2.3" fill="#38BDF8" />
    </svg>
  );
}
