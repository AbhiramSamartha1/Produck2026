import AppIcon from "./AppIcon";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useNovaEvent, useNovaGuide } from "./NovaGuideStore";
import { clips, defaultNovaEvent, describeNova, novaHintKey, NOVA_WAIT_MS } from "./NovaPolicy";
import "./Nova.css";

export { useNovaGuide };
const root = import.meta.env.BASE_URL + "nova/";
const muteKey = "proofline.nova.muted";
const automaticKey = "proofline.nova.autoExplain";
function readSetting(key) {
  try { return localStorage.getItem(key) === "true"; }
  catch { return false; }
}
function writeSetting(key, value) {
  try { localStorage.setItem(key, String(value)); } catch {}
}
const formatTime = n => {
  const seconds = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const stateText = {
  loading: "Loading video", buffering: "Buffering", playing: "Playing",
  paused: "Paused", ended: "Complete", error: "Video unavailable"
};

export default function Nova() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = useNovaEvent(pathname);
  const event = active?.event || defaultNovaEvent(pathname);
  const advice = describeNova(event, active?.facts);
  const contextKey = active ? `${active.pathname}:${active.token}:${active.revision}` : `idle:${pathname}`;
  const silent = advice.mode === "silent";
  const [slowKey, setSlowKey] = useState(null);
  const [hint, setHint] = useState(null);
  const seen = useRef(new Set());
  const [autoExplain, setAutoExplain] = useState(() => readSetting(automaticKey));
  const [muted, setMuted] = useState(() => readSetting(muteKey));
  const [session, setSession] = useState(null);
  const [clock, setClock] = useState({ current: 0, duration: 0 });
  const [phase, setPhase] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const launch = useRef(null);
  const close = useRef(null);
  const video = useRef(null);
  const reduced = useReducedMotion();
  const hintKey = novaHintKey(active, advice);
  const eligible = !!hintKey && (advice.mode === "need" || advice.mode === "milestone" ||
    (advice.mode === "wait" && slowKey === contextKey));
  const showHint = !session && eligible && hint === hintKey && !silent;
  const opened = !!session && !silent && session.contextKey === contextKey;
  const playing = phase === "playing";
  const playbackActive = playing || phase === "buffering";
  const loading = phase === "loading" || phase === "buffering";
  const failed = phase === "error";

  useEffect(() => {
    setSlowKey(null);
    if (advice.mode !== "wait" || !active) return;
    const remaining = Math.max(0, NOVA_WAIT_MS - (Date.now() - active.startedAt));
    const timer = setTimeout(() => setSlowKey(contextKey), remaining);
    return () => clearTimeout(timer);
  }, [contextKey, advice.mode]);

  // Old clips must stop before navigation, a new operation, or dictation.
  useLayoutEffect(() => {
    if (session && (session.contextKey !== contextKey || silent)) {
      video.current?.pause();
      setSession(null);
    }
  }, [contextKey, silent, session?.contextKey]);

  function begin(currentAdvice, source = "manual", play = false, chosenClip = currentAdvice.clip) {
    if (silent) return;
    video.current?.pause();
    setHint(null);
    setClock({ current: 0, duration: 0 });
    setPhase("loading");
    setAttempt(n => n + 1);
    setSession({ contextKey, advice: currentAdvice, clip: chosenClip, play, source });
  }

  // Prompt only in response to real, current evidence/workflow events. One
  // educational success hint per workflow; a new request can report its own
  // failures. No focus stealing and no unsolicited audio by default.
  useEffect(() => {
    if (!eligible || silent) {
      setHint(null);
      return;
    }
    if (seen.current.has(hintKey)) return;
    seen.current.add(hintKey);
    setHint(hintKey);
    if (autoExplain && advice.mode !== "wait" && !document.hidden && !document.querySelector("dialog[open]")) {
      begin(advice, "automatic", true);
    }
  }, [hintKey, eligible, contextKey, autoExplain]);

  useEffect(() => {
    writeSetting(muteKey, muted);
  }, [muted]);
  useEffect(() => {
    writeSetting(automaticKey, autoExplain);
  }, [autoExplain]);

  // Prevent audio from interfering with external dialogs or a hidden tab.
  useEffect(() => {
    function silenceWhenCovered() {
      if (document.hidden || document.querySelector("dialog[open]")) video.current?.pause();
    }
    const observer = new MutationObserver(silenceWhenCovered);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    document.addEventListener("visibilitychange", silenceWhenCovered);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", silenceWhenCovered); };
  }, []);

  useEffect(() => {
    if (!opened || !session?.play || !video.current) return;
    const el = video.current;
    let current = true;
    if (document.hidden || document.querySelector("dialog[open]")) {
      setPhase("paused");
      return;
    }
    el.play().catch(() => {
      if (current && !el.error) setPhase("paused");
    });
    return () => { current = false; el.pause(); };
  }, [opened, session?.play, session?.clip, attempt]);

  function dismiss(restoreFocus = false) {
    video.current?.pause();
    setHint(null);
    setSession(null);
    if (restoreFocus) requestAnimationFrame(() => launch.current?.focus({ preventScroll: true }));
  }
  useEffect(() => {
    if (opened && session?.source === "manual") close.current?.focus({ preventScroll: true });
  }, [opened, session?.source]);
  useEffect(() => {
    if (!opened && !showHint) return;
    function escape(e) {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      dismiss(opened);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [opened, showHint]);

  function actionNext(action) {
    if (!action) return;
    dismiss(false);
    if (action.to) { navigate(action.to); return; }
    const container = action.targetId ? document.getElementById(action.targetId) : document;
    const target = (action.selector && container?.querySelector(action.selector)) || (action.targetId ? container : null);
    if (!target) return;
    requestAnimationFrame(() => {
      if (!target.isConnected) return;
      target.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
      if (target.matches("button,input,select,a,textarea")) target.focus({ preventScroll: true });
    });
  }
  function startVideo(chosenClip = session?.clip) {
    if (!session || !clips[chosenClip] || silent) return;
    video.current?.pause();
    setPhase("loading");
    setClock({ current: 0, duration: 0 });
    setAttempt(n => n + 1);
    setSession(prev => prev ? { ...prev, clip: chosenClip, play: true } : null);
  }
  function syncVideo(e) {
    const el = e.currentTarget;
    setClock({ current: Number.isFinite(el.currentTime) ? el.currentTime : 0, duration: Number.isFinite(el.duration) ? el.duration : 0 });
  }
  function toggle() {
    const el = video.current;
    if (!el || failed || silent) return;
    if (el.paused || el.ended) {
      if (el.ended) el.currentTime = 0;
      el.play().catch(() => { if (!el.error) setPhase("paused"); });
    } else el.pause();
  }
  function seek(e) {
    const el = video.current;
    if (!el || !Number.isFinite(el.duration)) return;
    el.currentTime = Math.max(0, Math.min(el.duration, Number(e.target.value)));
    syncVideo({ currentTarget: el });
    if (phase === "ended" && !el.ended) setPhase("paused");
  }

  if (silent) return null;
  const current = opened ? session.advice : advice;
  const currentClip = opened ? clips[session.clip] : null;
  const icon = advice.mode === "need" ? "alert" : advice.mode === "wait" ? "clock" : "sparkle";
  const demoAdvice = { title: "Proofline walkthrough", message: "Watch the three-part product demonstration.", clip: 18 };
  const dictationAdvice = { title: "Voice input", message: "In Google Chrome, allow microphone access, dictate your question, then finish and review the captured text. NOVA stays silent during dictation.", clip: 13 };

  return <aside className="nv nv-smart" aria-label="NOVA contextual guide">
    {!opened && !showHint && <motion.button type="button" ref={launch} className="nv-launch nv-quiet-launch"
      whileHover={reduced ? undefined : { y: -2 }} whileTap={reduced ? undefined : { y: 2 }}
      aria-label="Ask NOVA for context-specific help" aria-expanded={false}
      title="NOVA — explain the current step" onClick={() => begin(advice)}>
      <span className="nv-launch-avatar"><img src={root + "portrait.jpg"} alt="" /></span>
      <span className="nv-launch-copy"><strong>NOVA<span className="nv-dot">.</span></strong><small>Explain this step</small></span>
      <AppIcon name="info" size={19} />
    </motion.button>}

    {!opened && showHint && <motion.section key={hintKey} className={`nv-nudge nv-nudge-${advice.mode}`} aria-label="NOVA contextual hint"
      initial={reduced ? false : { opacity: 0, y: 14, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 27 }}>
      <div className="nv-nudge-header">
        <div className="nv-nudge-avatar"><img src={root + "portrait.jpg"} alt="" /></div>
        <div><strong>NOVA<span className="nv-dot">.</span></strong><small>Contextual guidance</small></div>
        <button type="button" className="nv-nudge-close" aria-label="Dismiss NOVA hint" onClick={() => dismiss(false)}><AppIcon name="close" size={19} /></button>
      </div>
      <div role="status" className="nv-nudge-text">
        <div className="nv-nudge-title"><AppIcon name={icon} size={20} /><h3>{advice.title}</h3></div>
        <p>{advice.message}</p>
      </div>
      <div className="nv-nudge-actions">
        {advice.action && <button type="button" className="nv-smart-action" onClick={() => actionNext(advice.action)}>{advice.action.label}<AppIcon name="next" size={17} /></button>}
        <button type="button" className="nv-smart-listen" onClick={() => begin(advice, "manual", true)}><AppIcon name="play" size={18} /> Explain</button>
      </div>
    </motion.section>}

    {opened && <motion.section key={contextKey} className="nv-panel nv-context-panel" role="dialog" aria-label="Nova guide"
      initial={reduced ? false : { opacity: 0, y: 16, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 29 }}>
      <header className="nv-header">
        <div className="nv-header-avatar"><img src={root + "portrait.jpg"} alt="" /></div>
        <div className="nv-heading"><strong>NOVA<span className="nv-dot">.</span></strong><small>Guidance for this step</small></div>
        <button type="button" className="nv-close" ref={close} aria-label="Close Nova" onClick={() => dismiss(true)}><AppIcon name="close" size={21} /></button>
      </header>
      <div className="nv-caption" aria-live="polite">
        <div className="nv-caption-kicker"><AppIcon name={current.mode === "need" ? "alert" : "info"} size={16} /> {session.clip >= 18 ? "Product walkthrough" : "Current step"}</div>
        <h3>{current.title}</h3><p>{current.message}</p>
      </div>
      {session.play && <>
        <div className="nv-media">
          {failed ? <div className="nv-media-fallback">
            <img src={root + "portrait.jpg"} alt="Nova" />
            <p>Video unavailable. The contextual explanation above is still available.</p>
            <button className="nv-retry" type="button" onClick={() => startVideo()}><AppIcon name="refresh" size={17} /> Retry video</button>
          </div> :
          <video key={session.clip + "-" + attempt} ref={video} preload="auto" playsInline muted={muted}
            disablePictureInPicture aria-label={currentClip?.[1]} poster={root + "portrait.jpg"}
            src={root + "nova-" + currentClip?.[0] + "-" + session.clip + ".mp4"}
            onLoadedMetadata={syncVideo} onDurationChange={syncVideo} onTimeUpdate={syncVideo}
            onPlaying={() => setPhase("playing")}
            onPause={e => { if (!e.currentTarget.ended && !e.currentTarget.error) setPhase("paused"); }}
            onWaiting={e => { if (!e.currentTarget.paused) setPhase("buffering"); }}
            onCanPlay={e => { if (e.currentTarget.paused && !e.currentTarget.ended) setPhase(p => p === "loading" || p === "buffering" ? "paused" : p); }}
            onError={() => { setPhase("error"); setClock({ current: 0, duration: 0 }); }}
            onEnded={() => {
              if (session.clip === 18 || session.clip === 19) startVideo(session.clip + 1);
              else if (session.source === "automatic") dismiss(false);
              else setPhase("ended");
            }} />}
          <div className="nv-media-badge" aria-live="polite"><span className={`nv-media-dot nv-${phase}`}/>{stateText[phase]}</div>
          <span className="nv-media-brand"><AppIcon name="sparkle" size={18} /> NOVA</span>
          {loading && <div className="nv-buffer" aria-hidden="true"><AppIcon name="loading" size={28} className="pl-spin" /></div>}
          {playing && <div className="nv-equalizer" aria-hidden="true">{[0,1,2,3,4].map(n => <i key={n} style={{ animationDelay: `${n * -.16}s` }} />)}</div>}
        </div>
        <div className="nv-transport">
          <div className="nv-seek-row">
            <span>{formatTime(clock.current)}</span>
            <input className="nv-seek" aria-label="Nova playback position" type="range" min="0" max={clock.duration || 1} step=".01"
              value={Math.min(clock.current, clock.duration || 1)} disabled={failed || !clock.duration} onChange={seek}
              style={{ "--nv-progress": `${clock.duration ? clock.current / clock.duration * 100 : 0}%` }} />
            <span>{formatTime(clock.duration)}</span>
          </div>
          <div className="nv-tools nv-compact-tools">
            <button type="button" className="nv-control nv-play" disabled={failed} aria-label={playbackActive ? "Pause Nova" : "Play Nova"} onClick={toggle}><AppIcon name={playbackActive ? "pause" : "play"} size={22} /></button>
            <button type="button" className="nv-control" aria-label={muted ? "Unmute Nova" : "Mute Nova"} aria-pressed={muted} onClick={() => setMuted(v => !v)}><AppIcon name={muted ? "mute" : "volume"} size={20} /></button>
            <button type="button" className="nv-control" aria-label="Replay Nova clip" disabled={failed} onClick={() => startVideo()}><AppIcon name="refresh" size={20} /></button>
            <button type="button" className="nv-context-text" onClick={() => { video.current?.pause(); setSession(prev => prev ? { ...prev, play: false } : null); }}>Text only</button>
          </div>
        </div>
      </>}
      <div className="nv-context-actions">
        {current.action && <button type="button" className="nv-smart-action" onClick={() => actionNext(current.action)}>{current.action.label}<AppIcon name="next" size={19}/></button>}
        {!session.play && <button type="button" className="nv-smart-listen" onClick={() => startVideo()}><AppIcon name="play" size={20} /> Play explanation</button>}
        {!session.play && event === "research-idle" && <>
          <button type="button" className="nv-context-secondary" onClick={() => begin(dictationAdvice, "manual", true)}><AppIcon name="microphone" size={18} /> Voice input guide</button>
          <button type="button" className="nv-context-secondary" onClick={() => begin(demoAdvice, "manual", true)}><AppIcon name="play" size={18} /> Watch product demo</button>
        </>}
      </div>
      <label className="nv-auto-setting"><input type="checkbox" checked={autoExplain} onChange={e => setAutoExplain(e.target.checked)} /><span><strong>Play explanations automatically</strong><small>Only for new contextual hints. Browser audio restrictions may apply.</small></span></label>
    </motion.section>}
  </aside>;
}
