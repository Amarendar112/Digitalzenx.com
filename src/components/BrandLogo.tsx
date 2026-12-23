interface BrandLogoProps {
  showSubline?: boolean;
}

export function BrandLogo({ showSubline = false }: BrandLogoProps) {
  return (
    <span className="brand-link">
      <span className="brand-wordmark-wrap">
        <span className="brand-wordmark-text">DigitalZen</span>
        <span className="brand-wordmark-x" aria-hidden="true">
          <svg width="24" height="26" viewBox="0 0 28 30" fill="none">
            <path
              d="M3 4L25 26"
              stroke="#E11D24"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M25 2L3 28"
              stroke="#DC2626"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </span>
      {showSubline && <span className="brand-sub">Innovate · Automate · Accelerate</span>}
    </span>
  );
}
