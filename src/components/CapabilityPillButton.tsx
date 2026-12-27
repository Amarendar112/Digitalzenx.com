import { ArrowRight, type LucideIcon } from 'lucide-react';

interface CapabilityPillButtonProps {
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
}

export function CapabilityPillButton({
  label,
  icon: Icon,
  href,
  onClick,
}: CapabilityPillButtonProps) {
  const content = (
    <>
      <span className="capability-pill-icon" aria-hidden="true">
        <Icon size={13} strokeWidth={2} />
      </span>
      <span>{label}</span>
      <ArrowRight
        className="capability-pill-arrow"
        size={15}
        strokeWidth={2}
        aria-hidden="true"
      />
    </>
  );

  if (href && href !== '#contact') {
    return (
      <a href={href} className="capability-pill-btn">
        {content}
      </a>
    );
  }

  return (
    <button type="button" className="capability-pill-btn" onClick={onClick}>
      {content}
    </button>
  );
}
