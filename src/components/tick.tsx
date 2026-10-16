/** The tick for statuses and bullets. One hand-set path: a short left stroke and a heavier right stroke, like a pen that pressed harder on the way up. The brand mark is the hallmark in logo.tsx. */
export function Tick({ size = 24, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      <path d="M4.5 12.8 9.4 17.6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9.4 17.6 20 5.6" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
