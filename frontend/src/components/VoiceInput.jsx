import React, { useEffect, useRef, useState } from "react";
import "./Microphone.css";

export default function VoiceInput({ disabled, onText, onBusy }) {
  const current = useRef(null);
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const brands = navigator.userAgentData?.brands;
  const chrome = brands?.length
    ? brands.some(b => b.brand === "Google Chrome")
    : /Chrome\//.test(navigator.userAgent) && !/Edg|OPR|SamsungBrowser/.test(navigator.userAgent);
  const Speech = chrome && (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => () => {
    const job = current.current;
    current.current = null;
    if (job) {
      clearTimeout(job.timer);
      job.rec.abort();
    }
  }, []);

  function toggle() {
    if (current.current) {
      current.current.stop();
      return;
    }
    if (!Speech || disabled) return;
    const job = { rec: new Speech(), saved: [], partial: "", stopping: false };
    current.current = job;
    const rec = job.rec;
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    function finish(note = "") {
      if (current.current !== job) return;
      clearTimeout(job.timer);
      current.current = null;
      setPending(false);
      setActive(false);
      onBusy(false);
      const text = [...job.saved, job.partial].filter(Boolean).join(" ").trim();
      if (!text) return setMessage(note || "No speech detected. Your question is unchanged.");
      if (text.length > 350) {
        setMessage("Over 350 characters. Copy and shorten this transcript: " + text);
        return;
      }
      onText(text);
      setMessage(note ? note + " Review the captured text." : "Review your question before submitting.");
    }

    job.stop = () => {
      if (job.stopping || current.current !== job) return;
      job.stopping = true;
      clearTimeout(job.timer);
      setActive(false);
      setMessage("Finishing transcription…");
      if (job.waiting) return finish();
      // Only wait for final recognition results AFTER the user presses Stop.
      job.timer = setTimeout(() => {
        finish("Chrome did not return a final result.");
        rec.abort();
      }, 8000);
      try { rec.stop(); } catch { finish(); }
    };

    function start() {
      if (current.current !== job || job.stopping) return;
      job.waiting = false;
      try { rec.start(); }
      catch { finish("Microphone unavailable. Check Chrome permissions."); }
    }
    rec.onstart = () => {
      if (current.current === job && !job.stopping)
        setMessage("Listening… Press Stop when you finish speaking.");
    };
    rec.onresult = event => {
      if (current.current !== job) return;
      job.partial = Array.from(event.results, r => r[0].transcript.trim()).join(" ").trim();
    };
    rec.onerror = e => {
      if (e.error === "no-speech") return;
      const messages = {
        "not-allowed": "Allow microphone access in Chrome site settings.",
        "audio-capture": "Check your microphone connection.",
        network: "Speech service interrupted. Check your network."
      };
      finish(messages[e.error] || "Chrome interrupted dictation.");
    };
    rec.onend = () => {
      if (current.current !== job) return;
      if (job.stopping) return finish();
      // Chrome can end a session during a pause. Preserve it and resume.
      if (job.partial) job.saved.push(job.partial);
      job.partial = "";
      job.waiting = true;
      setMessage("Resuming microphone… Press Stop to finish.");
      job.timer = setTimeout(start, 250);
    };
    setPending(true);
    onBusy(true);
    setActive(true);
    setMessage("Starting microphone…");
    start();
  }

  const label = active ? "Finish dictation" : "Dictate a question in Google Chrome";
  return <>
    <button className="proofline-mic" type="button" disabled={disabled || !Speech || (pending && !active)}
      aria-label={label} aria-pressed={active} title={label} onClick={toggle}>
      {active ? <span style={{fontSize: 12, fontWeight: 700}}>Stop</span> : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <rect x="8.5" y="2" width="7" height="12.5" rx="3.5" fill="currentColor" fillOpacity=".18"/>
        <path d="M5 10.5v.5a7 7 0 0 0 14 0v-.5M12 18v4m-3 0h6"/>
      </svg>}
    </button>
    <small role="status" className="mic-notice">{!Speech
      ? "Open in Google Chrome for dictation, or type your question."
      : message || "Tap the mic to start, then Stop to fill the question. Chrome may process speech online."}</small>
  </>;
}
