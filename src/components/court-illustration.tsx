type Props = { variant?: "padel" | "pickleball" | "community"; label?: string };

export function CourtIllustration({ variant = "padel", label }: Props) {
  return <div className={`court-art court-art-${variant}`} {...(label?{role:"img","aria-label":label}:{"aria-hidden":true as const})}>
    <div className="court-orbit court-orbit-one"/><div className="court-orbit court-orbit-two"/>
    <div className="court-surface"><span className="court-service court-service-one"/><span className="court-service court-service-two"/><span className="court-center"/><span className="court-net"/></div>
    <span className="court-ball"/><span className="court-art-label">NOVA</span>
  </div>;
}
