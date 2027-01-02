interface BrandLogoProps {
  showSubline?: boolean;
}

export function BrandLogo({ showSubline = false }: BrandLogoProps) {
  return (
    <span className="brand-link">
      <img
        src="/images/digitalzenx-dx-logo.png"
        alt="DigitalZenX"
        width={960}
        height={135}
        className="brand-logo-img"
        decoding="async"
        draggable={false}
      />
      {showSubline && <span className="brand-sub">Innovate · Automate · Accelerate</span>}
    </span>
  );
}
