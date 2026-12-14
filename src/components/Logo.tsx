/** VOLK wordmark: square-cut letters that read on a tee print, a swing tag and a favicon. */
export function Logo({ className = "", title = "VOLK", flat = false }: { className?: string; title?: string; flat?: boolean }) {
  return (
    <svg viewBox="0 0 184 48" className={flat ? className : `volk-metal ${className}`} role="img" aria-label={title} fill={flat ? "currentColor" : "url(#vkm)"}>
      <title>{title}</title>
      {!flat && (
        <defs>
          <linearGradient id="vkm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--vm1)" }} />
            <stop offset=".38" style={{ stopColor: "var(--vm2)" }} />
            <stop offset=".52" style={{ stopColor: "var(--vm3)" }} />
            <stop offset=".7" style={{ stopColor: "var(--vm4)" }} />
            <stop offset="1" style={{ stopColor: "var(--vm5)" }} />
          </linearGradient>
        </defs>
      )}
      <polygon points="0,0 12.5,0 22,32.5 31.5,0 44,0 28.5,48 15.5,48" />
      <path fillRule="evenodd" d="M50 0H90V48H50Z M61.5 11.5V36.5H78.5V11.5Z" />
      <path d="M97 0H109V36H133V48H97Z" />
      <path d="M139 0H151V18.5L167 0H182.5L161.5 23L184 48H168.5L151 27.8V48H139Z" />
    </svg>
  );
}

export function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d="M0 0H48V48H0Z M5 5V43H43V5Z" />
      <polygon points="11,12 17,12 21.5,28 26,12 32,12 24.5,36 18.5,36" />
    </svg>
  );
}

/** Wraps every "VOLK" in a string with the brushed-silver text style. */
export function Metal({ text }: { text: string }) {
  const parts = text.split(/(VOLK)/);
  return <>{parts.map((p, i) => (p === "VOLK" ? <span key={i} className="vk-metal">VOLK</span> : p))}</>;
}
