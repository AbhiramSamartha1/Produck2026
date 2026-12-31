import AppIcon from "./AppIcon";
import { motion, useReducedMotion } from "motion/react";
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
  const {pathname} = useLocation();
  return <Guide key={pathname} initial={paths[pathname] || 2} />;
}
function Guide({initial}) {
  const [cue,setCue] = useState(initial);
  const [clip,setClip] = useState(0);
  const [muted,setMuted] = useState(false);
  const [failed,setFailed] = useState(false);
  const [mic,setMic] = useState(false);
  const launch = useRef(null);
  const close = useRef(null);
  const video = useRef(null);
  const info = guides[clip || cue];
  const reduced = useReducedMotion();
  const [topics,setTopics] = useState(false);
  const trigger = useRef(null);
  const panel = useRef(null);
  useEffect(()=>{
    if (!topics) return;
    function outside(e) {
      if (!panel.current?.contains(e.target)) setTopics(false);
    }
    document.addEventListener("pointerdown",outside);
    return ()=>document.removeEventListener("pointerdown",outside);
  },[topics]);
  function show(id) {
    setTopics(false);
    setFailed(false);
    setPaused(true);
    if (id === clip && video.current) {
      video.current.currentTime = 0;
      video.current.play().catch(() => {});
    }
    setClip(id);
  }
  function dismiss() {
    setTopics(false);
    video.current?.pause();
    setClip(0);
    requestAnimationFrame(()=>launch.current?.focus({preventScroll:true}));
  }
  useLayoutEffect(() => {
    function suggest(e) {
      if (!guides[e.detail]) return;
      setCue(e.detail);
      setMic(e.detail === 13);
      if (e.detail === 13) {
        video.current?.pause();
        setClip(0);
      }
    }
    window.addEventListener("proofline:guide",suggest);
    return () => window.removeEventListener("proofline:guide",suggest);
  },[]);
  const opened = !!clip;
  useEffect(() => {
    if (!opened) return;
    if (!topics && !panel.current?.contains(document.activeElement)) close.current?.focus({preventScroll:true});
    function escape(e) {
      if (e.key === "Escape" && topics) {
        setTopics(false);
        trigger.current?.focus();
        return;
      }
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) dismiss();
    }
    window.addEventListener("keydown",escape);
    return () => window.removeEventListener("keydown",escape);
  },[opened,topics]);
  const [paused,setPaused] = useState(true);
  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(()=>setPaused(true));
    else el.pause();
  }
  return <aside className="nv" aria-label="Nova assistant">
    <motion.button
      whileHover={reduced ? {} : { y: -3 }}
      whileTap={reduced ? {} : { y: 2 }}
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
      <img src={root + "portrait.jpg"} alt="" />
      <span><strong>NOVA</strong><small>Research guide</small></span>
      <AppIcon name="sparkle" size={20} />
    </motion.button>
    {opened && <motion.section
      ref={panel}
      initial={reduced ? false : { opacity: 0, y: 16, scale: .97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 340, damping: 27 }}
      className="nv-panel"
      role="dialog"
      aria-label="Nova guide"
    >
      <header className="nv-header">
        <div className="nv-header-avatar"><img src={root + "portrait.jpg"} alt="" /></div>
        <div><strong>NOVA</strong><small>Research guide</small></div>
        <button type="button" className="nv-close" ref={close} aria-label="Close Nova" onClick={dismiss}><AppIcon name="close" size={22} /></button>
      </header>
      <div className="nv-media">
        {failed ? <div className="nv-media-fallback">
          <img src={root + "portrait.jpg"} alt="Nova" />
          <p>Video unavailable. You can still read Nova’s guide below.</p>
          <button className="nv-retry" type="button" onClick={() => setFailed(false)}><AppIcon name="refresh" /> Retry video</button>
        </div> :
        <video key={clip} ref={video} autoPlay playsInline muted={muted} disablePictureInPicture
          aria-label={info[1]} poster={root + "portrait.jpg"}
          src={root + "nova-" + info[0] + "-" + clip + ".mp4"}
          onPlaying={() => setPaused(false)} onPause={() => setPaused(true)}
          onError={() => { setFailed(true); setPaused(true); }}
          onEnded={() => { if (clip === 18 || clip === 19) show(clip + 1); else setPaused(true); }} />}
      </div>
      <div className="nv-caption" aria-live="polite">
        <h3>{info[1]}</h3>
        <p>{info[2]}</p>
      </div>
      <div className="nv-tools">
        <button type="button" className="nv-control" disabled={failed} aria-label={paused ? "Play Nova" : "Pause Nova"} onClick={toggle}>
          <AppIcon name={paused ? "play" : "pause"} size={20} />
        </button>
        <button type="button" className="nv-control" aria-label={muted ? "Unmute Nova" : "Mute Nova"} onClick={() => setMuted(!muted)}>
          <AppIcon name={muted ? "mute" : "volume"} size={20} />
        </button>
        <button type="button" className="nv-topics" ref={trigger} aria-expanded={topics} aria-controls="nova-topics" aria-label="Nova topics" onClick={() => setTopics(v => !v)}>
          <AppIcon name="list" size={18} /> Topics <AppIcon name={topics ? "chevronUp" : "down"} size={15} />
        </button>
        <button type="button" className="nv-next" aria-label={"Next · " + guides[next[clip]][1]} title={guides[next[clip]][1]} onClick={() => show(next[clip])}>
          <AppIcon name="next" size={20} />
        </button>
      </div>
      {topics && <motion.div id="nova-topics" className="nv-list"
        initial={reduced ? false : { opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        role="group" aria-label="Guide topics">
        <button type="button" className="nv-demo" onClick={() => { show(18); trigger.current?.focus(); }}><AppIcon name="play" size={17} /> Watch the demo</button>
        <div className="nv-topic-scroll">{Object.entries(guides).map(([id,g]) =>
          <button key={id} type="button" aria-current={Number(id) === clip ? "true" : undefined}
            onClick={() => { show(Number(id)); trigger.current?.focus(); }}>
            <AppIcon name={Number(id) === clip ? "check" : "next"} size={16} /> {g[1]}
          </button>)}</div>
      </motion.div>}
    </motion.section>}
  </aside>;
}
