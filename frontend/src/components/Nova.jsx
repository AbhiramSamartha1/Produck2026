import AppIcon from "./AppIcon";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./Nova.css";

const root = import.meta.env.BASE_URL + "nova/";
const guides = {
  1: ["welcome", "Meet Nova", "Start with a question or take a quick tour of Proofline."],
  2: ["tour", "Take a tour", "Explore research, web search and your saved library."],
  3: ["ask-evidence", "Ask your sources", "Ask a specific question about material you’ve saved."],
  4: ["web-search", "Search the web", "Discover pages, then inspect a result for evidence."],
  5: ["filters", "Narrow your search", "Choose a role and date range to refine the results."],
  6: ["inspect", "Inspect a result", "Open a result to find passages that match your question."],
  7: ["citation", "Verify a citation", "Compare the original quotation with the saved source text."],
  8: ["saved-sources", "Your saved sources", "Find and manage the pages in your library."],
  9: ["no-evidence", "No matching evidence", "Try a shorter question or add a relevant source."],
  10: ["searching", "Research in progress", "Wait for results before submitting another question."],
  11: ["success", "Review the evidence", "Read the passages before relying on the answer."],
  12: ["error", "Troubleshooting", "Read the message on the page and check your connection."],
  13: ["listening", "Voice input", "Use the microphone, then submit your finished question."],
  14: ["goodbye", "Finish your session", "Check your research history before you go."],
  16: ["report", "Save a report", "Use Print / Save as PDF at the end of a report."],
  17: ["goodbye", "Wrap up with Nova", "Come back to your saved sources for your next question."],
  18: ["demo-intro-judge", "Demo · Introduction", "Part 1 of 3 · Meet Proofline."],
  19: ["demo-features", "Demo · Features", "Part 2 of 3 · Explore the workflow."],
  20: ["demo-outro", "Demo · Closing", "Part 3 of 3 · Finish the demo."]
};
const next = {1:2,2:3,3:4,4:5,5:6,6:7,7:8,8:16,9:3,10:6,11:6,12:2,13:3,14:1,16:17,17:1,18:19,19:20,20:1};
const paths = {"/":1,"/search":4,"/evidence":3,"/saved-sources":8,"/backend-status":12};
export function useNovaGuide(id) {
  useEffect(() => {
    if (id) window.dispatchEvent(new CustomEvent("proofline:guide", {detail:id}));
  }, [id]);
}
export default function Nova() {
  const { pathname } = useLocation();
  return <Guide pathname={pathname} initial={paths[pathname] || 2} />;
}
const preferenceKey = "proofline.nova.muted";
function readMuted() {
  try { return localStorage.getItem(preferenceKey) === "true"; }
  catch { return false; }
}
const groups = [
  ["Get started", [1,2,13]],
  ["Research and evidence", [3,4,5,6,7,8,10,11,16]],
  ["Help and wrap up", [9,12,14,17]],
  ["Hackathon demo", [18,19,20]]
];

const formatTime = (n) => {
  const seconds = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const stateText = {
  loading: "Loading video",
  buffering: "Buffering",
  playing: "Playing",
  paused: "Paused",
  ended: "Complete",
  error: "Video unavailable"
};
function Guide({ initial, pathname }) {
  const [cue, setCue] = useState(initial);
  const [clip, setClip] = useState(0);
  const [muted, setMuted] = useState(readMuted);
  const [mic, setMic] = useState(false);
  const [phase, setPhase] = useState("loading");
  const [clock, setClock] = useState({ current: 0, duration: 0 });
  const [attempt, setAttempt] = useState(0);
  const [topics, setTopics] = useState(false);
  const [filter, setFilter] = useState("");
  const video = useRef(null);
  const launch = useRef(null);
  const close = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const search = useRef(null);
  const previousPath = useRef(pathname);
  const reduced = useReducedMotion();
  const opened = !!clip;
  const info = guides[clip || cue];
  const loading = phase === "loading" || phase === "buffering";
  const failed = phase === "error";
  const playing = phase === "playing";
  const playbackActive = playing || phase === "buffering";

  // Keep the panel and preferences intact when navigating, but do not let
  // an old clip continue speaking on another page.
  useLayoutEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      video.current?.pause();
      setCue(initial);
      setMic(false);
      setTopics(false);
      setFilter("");
    }
  }, [pathname, initial]);
  useLayoutEffect(() => {
    function suggest(e) {
      if (!guides[e.detail]) return;
      setCue(e.detail);
      const dictating = e.detail === 13;
      setMic(dictating);
      if (dictating) {
        video.current?.pause();
        setClip(0);
        setTopics(false);
      }
    }
    window.addEventListener("proofline:guide", suggest);
    return () => window.removeEventListener("proofline:guide", suggest);
  }, []);
  useEffect(() => {
    try { localStorage.setItem(preferenceKey, String(muted)); } catch {}
  }, [muted]);

  function show(id) {
    if (!guides[id] || mic) return;
    video.current?.pause();
    setTopics(false);
    setFilter("");
    setPhase("loading");
    setClock({ current: 0, duration: 0 });
    setAttempt(n => n + 1);
    setClip(id);
  }
  function dismiss() {
    video.current?.pause();
    setTopics(false);
    setClip(0);
    requestAnimationFrame(() => launch.current?.focus({ preventScroll: true }));
  }
  function select(id) {
    show(id);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  function syncVideo(e) {
    const el = e.currentTarget;
    setClock({
      current: Number.isFinite(el.currentTime) ? el.currentTime : 0,
      duration: Number.isFinite(el.duration) ? el.duration : 0
    });
  }
  // A gesture opens Nova. If autoplay is rejected, show a real Play button,
  // rather than reporting that an unplayed video is playing.
  useEffect(() => {
    if (!opened || !video.current) return;
    const el = video.current;
    let active = true;
    el.play().catch(() => {
      if (active && !el.error) setPhase("paused");
    });
    return () => { active = false; };
  }, [opened, clip, attempt]);
  useEffect(() => {
    if (opened) close.current?.focus({ preventScroll: true });
  }, [opened]);
  useEffect(() => {
    if (!topics) return;
    search.current?.focus({ preventScroll: true });
    function outside(e) {
      if (!panel.current?.contains(e.target)) setTopics(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [topics]);
  useEffect(() => {
    if (!opened) return;
    function escape(e) {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      if (topics) {
        setTopics(false);
        trigger.current?.focus();
      } else dismiss();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [opened, topics]);
  function toggle() {
    const el = video.current;
    if (!el || failed) return;
    if (el.paused || el.ended) {
      if (el.ended) el.currentTime = 0;
      el.play().catch(() => { if (!el.error) setPhase("paused"); });
    } else el.pause();
  }
  function seek(event) {
    const el = video.current;
    if (!el || !Number.isFinite(el.duration)) return;
    el.currentTime = Math.max(0, Math.min(el.duration, Number(event.target.value)));
    syncVideo({ currentTarget: el });
    if (phase === "ended" && !el.ended) setPhase("paused");
  }
  const matching = groups.map(([label, ids]) => [label, ids.filter(id =>
    !filter || (guides[id][1] + " " + guides[id][2]).toLowerCase().includes(filter.trim().toLowerCase())
  )]).filter(([, ids]) => ids.length);

  return <aside className="nv" aria-label="Nova assistant">
    <motion.button
      whileHover={reduced ? undefined : { y: -4, rotate: -.8 }}
      whileTap={reduced ? undefined : { y: 2 }}
      type="button"
      className="nv-launch"
      ref={launch}
      hidden={opened}
      disabled={mic}
      aria-expanded={opened}
      aria-label={mic ? "Nova paused during dictation" : "Nova · " + guides[cue][1]}
      title={"NOVA — " + guides[cue][1]}
      onClick={() => show(cue)}
    >
      <span className="nv-launch-avatar">
        <img src={root + "portrait.jpg"} alt="" />
        <span className="nv-presence" aria-hidden="true" />
      </span>
      <span className="nv-launch-copy"><strong>NOVA<span className="nv-dot">.</span></strong><small>{mic ? "Paused for dictation" : "Your research guide"}</small></span>
      <span className="nv-launch-arrow"><AppIcon name="sparkle" size={22} /></span>
    </motion.button>
    <AnimatePresence>
    {opened && <motion.section
      key="nova-panel"
      ref={panel}
      initial={reduced ? false : { opacity: 0, y: 22, scale: .95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: .97 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 29 }}
      className="nv-panel"
      role="dialog"
      aria-label="Nova guide"
    >
      <header className="nv-header">
        <div className="nv-header-avatar"><img src={root + "portrait.jpg"} alt="" /><span className="nv-presence" aria-hidden="true" /></div>
        <div className="nv-heading"><strong>NOVA<span className="nv-dot">.</span></strong><small>Personal video guide</small></div>
        <button type="button" className="nv-close" ref={close} aria-label="Close Nova" onClick={dismiss}><AppIcon name="close" size={21} /></button>
      </header>
      <div className="nv-media">
        {failed ? <div className="nv-media-fallback">
          <img src={root + "portrait.jpg"} alt="Nova" />
          <p>Video unavailable. The guide is still here for you.</p>
          <button className="nv-retry" type="button" onClick={() => show(clip)}><AppIcon name="refresh" size={17} /> Retry video</button>
        </div> :
        <video key={clip + "-" + attempt} ref={video} preload="auto" playsInline muted={muted}
          disablePictureInPicture aria-label={info[1]} poster={root + "portrait.jpg"}
          src={root + "nova-" + info[0] + "-" + clip + ".mp4"}
          onLoadedMetadata={syncVideo} onDurationChange={syncVideo} onTimeUpdate={syncVideo}
          onPlaying={() => setPhase("playing")}
          onPause={e => { if (!e.currentTarget.ended && !e.currentTarget.error) setPhase("paused"); }}
          onWaiting={e => { if (!e.currentTarget.paused) setPhase("buffering"); }}
          onCanPlay={e => { if (e.currentTarget.paused && !e.currentTarget.ended) setPhase(p => p === "loading" || p === "buffering" ? "paused" : p); }}
          onError={() => { setPhase("error"); setClock({ current: 0, duration: 0 }); }}
          onEnded={() => { if (clip === 18 || clip === 19) show(clip + 1); else setPhase("ended"); }} />}
        <div className="nv-media-badge" aria-live="polite"><span className={`nv-media-dot nv-${phase}`} />{stateText[phase]}</div>
        <span className="nv-media-brand" aria-hidden="true"><AppIcon name="sparkle" size={18} /> NOVA</span>
        {loading && <div className="nv-buffer" aria-hidden="true"><AppIcon name="loading" size={28} className="pl-spin" /></div>}
        {playing && <div className="nv-equalizer" aria-hidden="true">{[0, 1, 2, 3, 4].map(n => <i key={n} style={{ animationDelay: `${n * -.16}s` }} />)}</div>}
      </div>
      <div className="nv-caption" aria-live="polite">
        <div className="nv-caption-kicker"><AppIcon name="book" size={16} /> {clip >= 18 ? "Hackathon demo" : "Guided walkthrough"}</div>
        <h3>{info[1]}</h3>
        <p>{info[2]}</p>
      </div>
      <div className="nv-transport">
        <div className="nv-seek-row">
          <span>{formatTime(clock.current)}</span>
          <input className="nv-seek" aria-label="Nova playback position" type="range" min="0" max={clock.duration || 1} step=".01"
            value={Math.min(clock.current, clock.duration || 1)} disabled={failed || !clock.duration} onChange={seek}
            style={{ "--nv-progress": `${clock.duration ? clock.current / clock.duration * 100 : 0}%` }} />
          <span>{formatTime(clock.duration)}</span>
        </div>
        <div className="nv-tools">
          <button type="button" className="nv-control nv-play" disabled={failed} aria-label={playbackActive ? "Pause Nova" : "Play Nova"} onClick={toggle}>
            <AppIcon name={playbackActive ? "pause" : "play"} size={22} />
          </button>
          <button type="button" className="nv-control" aria-label={muted ? "Unmute Nova" : "Mute Nova"} aria-pressed={muted} onClick={() => setMuted(v => !v)}>
            <AppIcon name={muted ? "mute" : "volume"} size={20} />
          </button>
          <button type="button" className="nv-control" aria-label="Replay Nova clip" disabled={failed} onClick={() => show(clip)}><AppIcon name="refresh" size={20} /></button>
          <button type="button" className="nv-topics" ref={trigger} aria-expanded={topics} aria-controls="nova-topics" aria-label="Nova topics" onClick={() => setTopics(v => !v)}>
            <AppIcon name="list" size={19} /> Topics <AppIcon name={topics ? "chevronUp" : "down"} size={15} />
          </button>
          <button type="button" className="nv-next" aria-label={"Next · " + guides[next[clip || cue] || 1][1]} title={guides[next[clip || cue] || 1][1]} onClick={() => show(next[clip || cue] || 1)}>
            <span>Next</span><AppIcon name="next" size={20} />
          </button>
        </div>
      </div>
      {cue !== clip && !topics && <button className="nv-context" type="button" onClick={() => show(cue)}>
        <span className="nv-context-icon"><AppIcon name="sparkle" size={20}/></span>
        <span><small>Suggested for this screen</small><strong>{guides[cue][1]}</strong></span>
        <AppIcon name="next" size={20} />
      </button>}
      <AnimatePresence initial={false}>
      {topics && <motion.div key="topics" id="nova-topics" className="nv-list"
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .17 }}
        role="group" aria-label="Guide topics">
        <div className="nv-topic-search"><AppIcon name="search" size={18}/><input ref={search} type="search" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Search Nova topics" placeholder="Find a guide…" /></div>
        <button type="button" className="nv-demo" onClick={() => select(18)}><AppIcon name="play" size={19} /> Watch the full demo <AppIcon name="next" size={18} /></button>
        <div className="nv-topic-scroll">{matching.length ? matching.map(([label, ids]) =>
          <div className="nv-topic-group" key={label}>
            <h4>{label}</h4>
            {ids.map(id => <button key={id} type="button" aria-current={id === clip ? "true" : undefined} onClick={() => select(id)}>
              <AppIcon name={id === clip ? "check" : "play"} size={16} /> {guides[id][1]}
            </button>)}
          </div>) : <p className="nv-no-topics">No matching guides.</p>}</div>
      </motion.div>}
      </AnimatePresence>
    </motion.section>}
    </AnimatePresence>
  </aside>;
}
