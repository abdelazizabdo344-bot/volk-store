type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "square" as const, "aria-hidden": true };

export const IconBag = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const IconSearch = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
);
export const IconUser = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></svg>
);
export const IconHeart = ({ className = "size-6", filled = false }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" className={className} {...base} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z" />
  </svg>
);
export const IconMenu = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 7h18M3 12h18M3 17h12" /></svg>
);
export const IconClose = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m5 5 14 14M19 5 5 19" /></svg>
);
export const IconArrow = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={`${className} rtl:-scale-x-100`} {...base}><path d="M4 12h15M13 6l6 6-6 6" /></svg>
);
export const IconMinus = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 12h14" /></svg>
);
export const IconPlus = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 12h14M12 5v14" /></svg>
);
export const IconFilter = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
);
export const IconCheck = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const IconWhatsApp = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
  </svg>
);
export const IconInstagram = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>
);
export const IconFacebook = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4A20 20 0 0 0 14.3 4c-2.2 0-3.8 1.3-3.8 3.8v2.7H8v3h2.5V21h3Z" /></svg>
);
export const IconTikTok = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M16.6 3c.3 2.1 1.5 3.6 3.6 3.8v2.8a7 7 0 0 1-3.6-1.1v6.3a5.7 5.7 0 1 1-5.7-5.7l.6.1v2.9a2.8 2.8 0 1 0 2.2 2.7V3h2.9Z" /></svg>
);
export const IconCash = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="2.5" y="6" width="19" height="12" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5v5M18 9.5v5" /></svg>
);
export const IconTruck = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3.2v3.3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>
);
export const IconExchange = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M4 9h14l-3.5-3.5M20 15H6l3.5 3.5" /></svg>
);
export const IconRuler = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="m3.5 15.5 12-12 5 5-12 12z" /><path d="m7 12 2 2M9.5 9.5l1.5 1.5M12 7l2 2" /></svg>
);
/** Light bulb for the day / night switch. Its lit and off looks are set in CSS (.vk-bulb in globals.css). */
export const IconBulb = ({ className = "" }: P) => (
  <svg viewBox="0 0 24 24" className={className || undefined} {...base}>
    <defs>
      <radialGradient id="vk-bulb-glow">
        <stop offset="0" stopColor="#F3D27A" stopOpacity=".75" />
        <stop offset="1" stopColor="#F3D27A" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle className="b-glow" cx="12" cy="9" r="10" fill="url(#vk-bulb-glow)" stroke="none" />
    <g>
      <path className="b-ray" d="M12 .4V2" />
      <path className="b-ray" d="m5.6 3 1.2 1.2" />
      <path className="b-ray" d="m18.4 3-1.2 1.2" />
      <path className="b-ray" d="M2.8 9.4h1.6" />
      <path className="b-ray" d="M21.2 9.4h-1.6" />
    </g>
    <path className="b-glass" d="M9.6 16.2V15c0-1.1-.7-1.8-1.4-2.5a5.4 5.4 0 1 1 7.6 0c-.7.7-1.4 1.4-1.4 2.5v1.2Z" />
    <path className="b-wire" strokeWidth={1.2} d="M10.4 16v-2.6l.8-1.6.8 1.2.8-1.2.8 1.6V16" />
    <path d="M9.6 18.4h4.8M10.4 20.6h3.2" />
  </svg>
);
