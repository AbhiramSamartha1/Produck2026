import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "motion/react";
import AppIcon from "./AppIcon";

type ArtKind = "research" | "search" | "evidence" | "library";
const art: Record<ArtKind, { file: string; fallback: string; alt: string }> = {
  research: { file: "research-duck.webp", fallback: "search.svg", alt: "A sculptural yellow duck inspecting evidence with a magnifying glass" },
  search: { file: "search-3d.webp", fallback: "search.svg", alt: "Illustrated researchers examining information with a magnifying glass" },
  evidence: { file: "evidence-3d.webp", fallback: "evidence.svg", alt: "An illustration of people reviewing a document and its checkmark" },
  library: { file: "library-3d.webp", fallback: "library.svg", alt: "Illustrated researchers organising a digital archive" },
};

/** Relative CSS 3D layers, with one spring value per axis and a static poster fallback. */
function TiltArtwork({ kind }: { kind: ArtKind }) {
  const reduced = useReducedMotion();
  const surface = useRef<HTMLDivElement>(null);
  const [visible,setVisible] = useState(true);
  const [active,setActive] = useState(!document.hidden);
  useEffect(() => {
    const element = surface.current;
    const observer = element && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "80px" }) : null;
    if (element) observer?.observe(element);
    const visibility = () => setActive(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer?.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 140, damping: 24, mass: 0.7 });
  const rotateY = useSpring(y, { stiffness: 140, damping: 24, mass: 0.7 });

  function aim(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse" || !surface.current) return;
    const rect = surface.current.getBoundingClientRect();
    x.set(((event.clientY - rect.top) / rect.height - 0.5) * -15);
    y.set(((event.clientX - rect.left) / rect.width - 0.5) * 19);
  }
  function reset() { x.set(0); y.set(0); }
  const base = import.meta.env.BASE_URL + "illustrations/";
  return (
    <div className={`pl-art pl-art-${kind}`} ref={surface} data-animate={!reduced && visible && active ? "true" : "false"} onPointerMove={aim} onPointerLeave={reset}>
      <motion.div className="pl-art-stage" style={reduced ? {} : { rotateX, rotateY }}>
        <span aria-hidden="true" className="pl-art-ring" />
        <span aria-hidden="true" className="pl-art-orbit" />
        <span aria-hidden="true" className="pl-art-orbit-secondary" />
        <span aria-hidden="true" className="pl-art-floor" />
        <img
          className="pl-art-image"
          src={base + art[kind].file}
          alt={art[kind].alt}
          width={1000}
          height={1000}
          fetchPriority={kind === "research" ? "high" : "auto"}
          draggable={false}
          onError={(event) => {
            const element = event.currentTarget;
            if (!element.src.endsWith(art[kind].fallback)) element.src = base + art[kind].fallback;
          }}
        />
        <span className="pl-art-spark" aria-hidden="true"><AppIcon name="sparkle" size={32} /></span>
        <span className="pl-art-stamp" aria-hidden="true">
          <AppIcon name={kind === "search" ? "globe" : kind === "library" ? "book" : "shield"} size={29} />
        </span>
      </motion.div>
    </div>
  );
}

export default function EditorialHero({ kind, eyebrow, title, description, action }: {
  kind: ArtKind; eyebrow: string; title: ReactNode; description: string; action?: ReactNode;
}) {
  return (
    <header className={`pl-editorial-hero pl-hero-${kind}`}>
      <div className="pl-hero-copy">
        <div className="pl-eyebrow"><AppIcon name={kind === "research" ? "sparkle" : kind === "search" ? "globe" : kind === "library" ? "book" : "shield"} size={18} /> {eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {action && <div className="pl-hero-actions">{action}</div>}
      </div>
      <TiltArtwork kind={kind} />
    </header>
  );
}
