import { useId } from "react";
import "./QuackLoader.css";

/** Original Proofline mascot artwork. Decorative, while the surrounding status
 * identifies the actual in-flight operation. No artificial API progress or delay. */
function QuackArtwork({ mini = false }: { mini?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg className={mini ? "pl-quack-mini" : "pl-quack-art"} viewBox="0 0 180 140" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={uid+"-gold"} x1="0" y1="0" x2=".82" y2="1">
          <stop stopColor="#fff8a8"/><stop offset=".48" stopColor="#ffd84a"/><stop offset="1" stopColor="#ed9b20"/>
        </linearGradient>
        <linearGradient id={uid+"-wing"} x2="1" y2="1">
          <stop stopColor="#fff3a1"/><stop offset="1" stopColor="#f7ae25"/>
        </linearGradient>
        <linearGradient id={uid+"-beak"} x2=".4" y2="1">
          <stop stopColor="#ffca86"/><stop offset="1" stopColor="#f27938"/>
        </linearGradient>
        <linearGradient id={uid+"-lens"} x2="1" y2="1">
          <stop stopColor="#fff" stopOpacity=".92"/><stop offset="1" stopColor="#a8ebc9" stopOpacity=".9"/>
        </linearGradient>
      </defs>
      {!mini && <g className="pl-quack-scene" stroke="#171614" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 86C8 61 28 26 78 16s88 9 93 38-25 46-47 53" strokeDasharray="4 7" opacity=".38" fill="none"/>
        <ellipse className="pl-quack-shadow" cx="86" cy="119" rx="52" ry="8" fill="#171614" stroke="none"/>
        <g className="pl-quack-paper" transform="translate(144 29) rotate(13)">
          <rect x="0" y="0" width="25" height="32" rx="4" fill="#fffefa"/>
          <path d="M17 0v9h8M6 18l4 4 9-10" fill="none" strokeWidth="2.5"/>
          <path d="M3 30h19" stroke="#a8ebc9" strokeWidth="3"/>
        </g>
        <g className="pl-quack-star" fill="#fffefa"><path d="M29 27l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="16" cy="62" r="3" fill="#ffd84a"/></g>
        <g className="pl-quack-ripple" fill="#bea9ff"><path d="M143 104l4-8 4 8 8 4-8 4-4 8-4-8-8-4z"/></g>
      </g>}
      <g className="pl-quack-hop" stroke="#171614" strokeWidth="3.3" strokeLinejoin="round" strokeLinecap="round" transform={mini ? "translate(-3 -3) scale(1.055)" : undefined}>
        <path d="M46 105c-6 7-2 12 8 12h12c3 0 4-4 1-6l-8-7M99 103c-3 8 1 13 10 13h11c4 0 5-4 1-6l-11-8" fill={`url(#${uid}-beak)`}/>
        <path d="M41 78c-12-2-19-8-24-15-4 14 0 26 12 34 4 13 24 21 48 17 25 0 50-17 48-41L88 53z" fill={`url(#${uid}-gold)`}/>
        <path d="M27 84c9 10 19 10 25 5" fill="none" stroke="#dc8b20" strokeWidth="2.5"/>
        <path d="M72 63c-5-9-5-19 0-31 5-14 17-23 33-23 21 0 34 13 34 34 0 16-9 27-20 34-6 4-18 6-27 2z" fill={`url(#${uid}-gold)`}/>
        <path d="M80 29c5-8 13-13 25-13" fill="none" stroke="#fff9cc" strokeWidth="5"/>
        <path d="M114 56c14-7 27-6 40 1-1 10-12 16-25 13l-13-5z" fill={`url(#${uid}-beak)`}/>
        <path d="M130 62c8 2 15 0 21-3" fill="none" strokeWidth="2"/>
        <ellipse cx="120" cy="44" rx="4.6" ry="6.7" fill="#171614" stroke="none"/><circle cx="121.5" cy="41.5" r="1.7" fill="#fff" stroke="none"/>
        <ellipse cx="110" cy="62" rx="6.5" ry="3.7" fill="#ff9ab4" opacity=".85" stroke="none"/>
        <path d="M66 75c-16-5-25 8-21 20 8 15 32 16 49-4 5-6 4-14-2-17-4-3-9 3-14 6z" fill={`url(#${uid}-wing)`}/>
        <path d="M54 84c-2 8 4 13 12 14" stroke="#fff4b1" strokeWidth="2.5" fill="none"/>
        {!mini && <g className="pl-quack-glass">
          <path d="M106 90l26-14" stroke="#171614" strokeWidth="13"/><path d="M106 90l26-14" stroke="#bea9ff" strokeWidth="7"/>
          <circle cx="141" cy="68" r="18" fill="#bea9ff"/><circle cx="141" cy="68" r="12.5" fill={`url(#${uid}-lens)`} strokeWidth="2.3"/>
          <path d="M134 64c2-5 5-7 9-7" stroke="#fff" strokeWidth="3" fill="none"/>
        </g>}
      </g>
    </svg>
  );
}

export function QuackMark() {
  return <span className="pl-quack-mark" aria-hidden="true"><QuackArtwork mini /></span>;
}

export default function QuackLoader({ title, detail, compact = false }: {
  title: string;
  detail?: string;
  compact?: boolean;
}) {
  return (
    <section className={`pl-quack-loader${compact ? " pl-quack-compact" : ""}`} role="status" aria-live="polite" aria-atomic="true">
      <div className="pl-quack-visual"><QuackArtwork /></div>
      <div className="pl-quack-copy">
        <span className="pl-quack-kicker">QUACK IN PROGRESS<span className="pl-quack-dots" aria-hidden="true"><i/><i/><i/></span></span>
        <strong>{title}</strong>
        {detail && <p>{detail}</p>}
        <div className="pl-quack-track" aria-hidden="true"><span /></div>
      </div>
    </section>
  );
}
