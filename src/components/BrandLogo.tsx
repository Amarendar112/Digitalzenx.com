interface BrandLogoProps {
  showSubline?: boolean;
}

export function BrandLogo({ showSubline = false }: BrandLogoProps) {
  return (
    <span className="brand-link">
      <img
        src="/images/digitalzenx-logo.png"
        alt="DigitalZenX"
        width={720}
        height={165}
        className="brand-logo-img"
        decoding="async"
        draggable={false}
      />
      {showSubline && <span className="brand-sub">Innovate · Automate · Accelerate</span>}
    </span>
  );
}
