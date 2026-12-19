import Link from "next/link";
import OrbitalLogoLoader from "./OrbitalLogoLoader";

export default function Logo({
  href = "/",
  compact = false,
  size = "md",
  spinning = false,
  speed = 1.6
}) {
  const content = (
    <OrbitalLogoLoader
      size={size}
      speed={speed}
      active={spinning}
      showText={!compact}
    />
  );

  if (!href) return content;
  return (
    <Link href={href} className="cp-logo-link" aria-label="CivicPulse Home">
      {content}
    </Link>
  );
}
