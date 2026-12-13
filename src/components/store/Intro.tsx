/**
 * Opening intro: the VOLK monogram locks together, "volk" rises letter by letter and a light runs across the metal.
 * Plays once per visit (sessionStorage), never with reduced motion, and any tap or key skips it.
 * The markup is hidden by CSS unless the inline script adds .intro to <html>, so pages without JS are never covered.
 * Pictures are cut from the brand logo and live in /public/intro.
 */
const SCRIPT = "(function(){var d=document.documentElement,K=\"volk-intro\";try{if(sessionStorage.getItem(K)||matchMedia(\"(prefers-reduced-motion: reduce)\").matches)return;sessionStorage.setItem(K,\"1\")}catch(e){return}d.classList.add(\"intro\");var B=\"/intro/\",F=[\"mono-l\",\"mono-r\",\"v\",\"o\",\"l\",\"k\",\"full\"],n=0,done=0,t;function off(){removeEventListener(\"click\",skip,true);removeEventListener(\"keydown\",skip,true)}function end(){if(done)return;done=1;clearTimeout(t);off();d.classList.remove(\"intro\",\"intro-play\",\"intro-out\")}function skip(e){if(done)return;if(e.type===\"click\"){e.preventDefault();e.stopPropagation()}d.classList.add(\"intro-out\");clearTimeout(t);t=setTimeout(end,320)}function play(){if(done||d.classList.contains(\"intro-play\")||d.classList.contains(\"intro-out\"))return;clearTimeout(t);d.classList.add(\"intro-play\");t=setTimeout(end,2800)}t=setTimeout(end,1600);F.forEach(function(f){var i=new Image();i.onload=i.onerror=function(){if(++n===F.length)play()};i.src=B+f+\".webp\"});addEventListener(\"click\",skip,true);addEventListener(\"keydown\",skip,true)})();";

const bg = (name: string) => ({ backgroundImage: `url(/intro/${name}.webp)` });
const LETTERS = ["v", "o", "l", "k"] as const;

export function Intro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="vi" aria-hidden="true">
        <div className="vi-logo">
          <div className="vi-mono">
            <div className="vi-p vi-ml" style={bg("mono-l")} />
            <div className="vi-p vi-mr" style={bg("mono-r")} />
          </div>
          {LETTERS.map((c) => (
            <div key={c} className={`vi-clip vi-c${c}`}>
              <div className="vi-p" style={bg(c)} />
            </div>
          ))}
          <div className="vi-sheen" style={{ WebkitMaskImage: "url(/intro/full.webp)", maskImage: "url(/intro/full.webp)" }} />
        </div>
      </div>
    </>
  );
}
