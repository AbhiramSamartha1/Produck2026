import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import AppIcon from "./AppIcon";
import "./ResultPresentation.css";

/** Native scrolling, no scroll hijacking. Each card reveals once, including
 * cards reached by keyboard, anchored links, and newly expanded evidence. */
export function ScrollReveal({ as = "article", className = "", children, id }: {
  as?: "article" | "div" | "section"; className?: string; children: ReactNode; id?: string;
}) {
  const reduced = useReducedMotion();
  const Component = as === "div" ? motion.div : as === "section" ? motion.section : motion.article;
  return <Component id={id} className={`pl-scroll-reveal ${className}`}
    style={reduced ? undefined : { transformPerspective: 1100, transformOrigin: "50% 50%" }}
    initial={reduced ? false : { opacity: .25, y: 42, rotateX: 9, scale: .975 }}
    whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
    viewport={{ once: true, amount: .08 }}
    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 185, damping: 25, mass: .88 }}>
    {children}
  </Component>;
}
export function safeSourceUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try { const parsed = new URL(value); if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href; } catch {}
}
export function SourceDomain({ url }: { url: string }) {
  const safe = safeSourceUrl(url);
  const domain = safe ? new URL(safe).hostname.replace(/^www\./i, "") : "Source";
  return <span className="pl-source-domain" title={safe || undefined}>
    <AppIcon name="globe" size={18} /><span>{domain}</span>
  </span>;
}
/** Search previews may contain markdown copied from a source. Clean only
 * preview presentation, never evidence passages or saved/copyable quotes. */
export function formatPreview(value: unknown, title?: string): string {
  if (typeof value !== "string") return "";
  const clean = value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1")
    .replace(/(^|\s)#{1,6}\s+/gm, "\n")
    .replace(/[*_]{2,3}([^\n]+?)[*_]{2,3}/g, "$1")
    .replace(/\x60([^\x60]+)\x60/g, "$1")
    .split(/\n+/)
    .map(line => line.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  if (title && clean.length > 1 && clean[0].localeCompare(title.trim(), "en", { sensitivity: "base" }) === 0) clean.shift();
  return clean.join("\n");
}
export function EvidenceMetadata({ id, freshness, start, end }: { id: string; freshness?: string; start?: number; end?: number }) {
  const normalized = (freshness || "unknown").toLowerCase();
  const label = /unknown|undated/.test(normalized) ? "Date unknown" :
    normalized.replaceAll("_", " ").replace(/^./, v => v.toUpperCase());
  return <>
    <div className="pl-evidence-meta">
      <span className="pl-citation-id"><AppIcon name="document" size={17} /><span>{id}</span></span>
      <span className={`pl-freshness pl-freshness-${normalized.replace(/[^a-z_-]/g, "")}`}><AppIcon name="calendar" size={16} /> {label}</span>
      {typeof start === "number" && typeof end === "number" && <span className="pl-offset" title="Character offsets in the saved extract; ending offset is exclusive"><AppIcon name="info" size={15}/> Characters {start.toLocaleString("en-US")}–{end.toLocaleString("en-US")}</span>}
    </div>
  </>;
}
export function EvidenceNotes({ warnings, title = "Evidence notes" }: { warnings?: string[]; title?: string }) {
  const notes = Array.from(new Set((warnings || []).filter(note => typeof note === "string" && note.trim())));
  if (!notes.length) return null;
  return <aside className="pl-evidence-notes">
    <span className="pl-notes-icon"><AppIcon name="alert" size={20} /></span>
    <div><strong>{title}</strong><ul>{notes.map(note => <li key={note}>{note}</li>)}</ul></div>
  </aside>;
}
