interface BrandLogoProps {
  showSubline?: boolean;
}

export function BrandLogo({ showSubline = false }: BrandLogoProps) {
  return (
    <span className="brand-link">
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="7"
          fill="#070D1D"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <path
          d="M9 12.5H19.5C23.6421 12.5 27 15.8579 27 20C27 24.1421 23.6421 27.5 19.5 27.5H9V12.5Z"
          stroke="#F8FAFC"
          strokeWidth="2.2"
        />
        <path
          d="M21 12.5L31 27.5M31 12.5L21 27.5"
          stroke="#3B82F6"
          strokeWidth="2.2"
          strokeLinecap="square"
        />
      </svg>
      <span>
        <span className="brand-wordmark">DIGITALZENX</span>
        {showSubline && <span className="brand-sub">Innovate · Automate · Accelerate</span>}
      </span>
    </span>
  );
}
