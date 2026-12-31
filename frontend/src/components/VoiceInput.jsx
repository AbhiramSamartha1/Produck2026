import AppIcon from "./AppIcon";
import React, { useEffect, useRef, useState } from "react";
import "./Microphone.css";

export default function VoiceInput({ disabled, onText, onBusy }) {
  const current = useRef(null);
  const [phase, setPhase] = useState("idle");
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
      job.rec?.abort();
    }
  }, []);

  function change(job, state, note) {
    job.phase = state;
    setPhase(state);
    setMessage(note);
  }

  function finish(job, note = "") {
    if (current.current !== job) return;
    clearTimeout(job.timer);
    current.current = null;
    onBusy(false);
    const text = job.saved.join(" ").trim();
    if (!text) return change(job, "idle", note || "No speech detected. Your question is unchanged.");
    if (text.length > 350) {
      return change(job, "idle", "Question exceeds 350 characters. Copy and shorten this transcript: " + text);
    }
    onText(text);
    change(job, "idle", note || "Review your question, then select Ask Proofline.");
  }

  function listen(job) {
    if (current.current !== job) return;
    const rec = new Speech();
    job.rec = rec;
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    let part = "";
    const live = () => current.current === job && job.rec === rec;
    change(job, "starting", "Starting microphone…");

    function settle(error = "") {
      if (!live()) return;
      clearTimeout(job.timer);
      job.rec = null;
      if (part) job.saved.push(part);
      if (job.phase === "finishing") return finish(job, error);
      if (job.phase === "pausing" || error) {
        change(job, "paused", error || "Paused. Select Resume or Finish to use your question.");
        return;
      }
      change(job, "listening", "Reconnecting microphone…");
      job.timer = setTimeout(() => listen(job), 300);
    }

    rec.onstart = () => {
      if (live() && job.phase === "starting")
        change(job, "listening", "Listening… Select Pause or Finish to use your question.");
    };
    rec.onresult = e => {
      if (live()) part = Array.from(e.results, r => r[0].transcript.trim()).filter(Boolean).join(" ");
    };
    rec.onerror = e => {
      if (e.error === "no-speech") return;
      const reason = {
        "not-allowed": "Allow microphone access in Chrome, then resume.",
        "audio-capture": "Check your microphone, then resume.",
        network: "Connection lost. Resume when online."
      };
      settle(reason[e.error] || "Dictation paused. Resume or use the captured text.");
    };
    rec.onend = () => settle();
    job.end = target => {
      if (current.current !== job || ["pausing","finishing"].includes(job.phase)) return;
      clearTimeout(job.timer);
      if (!job.rec) {
        if (target === "finishing") finish(job);
        else change(job, "paused", "Paused. Select Resume or Finish to use your question.");
        return;
      }
      change(job, target, target === "pausing" ? "Pausing…" : "Finishing transcription…");
      // Only wait for delayed final results after an explicit button press.
      job.timer = setTimeout(() => {
        settle("Chrome timed out. Check the text captured so far.");
        rec.abort();
      }, 8000);
      try { rec.stop(); } catch { settle(); }
    };
    try { rec.start(); } catch { settle("Microphone unavailable. Check permissions."); }
  }

  function start() {
    if (disabled || current.current || !Speech) return;
    const job = { saved: [] };
    current.current = job;
    onBusy(true);
    listen(job);
  }
  function pauseResume() {
    const job = current.current;
    if (!job) return;
    if (job.phase === "paused") listen(job);
    else if (job.phase === "listening" || job.phase === "starting") job.end("pausing");
  }

  const paused = phase === "paused";
  const busy = phase === "pausing" || phase === "finishing";
  const label = paused ? "Resume dictation" : "Pause dictation";
  return <>
    <div className="dictation-controls">
      {phase === "idle" ? (
        <button type="button" className="proofline-mic" disabled={disabled || !Speech}
          title="Dictate a question" aria-label="Dictate a question" onClick={start}>
          <AppIcon name="microphone" size={24} />
        </button>
      ) : <>
        <button type="button" className="proofline-mic dictation-pause" disabled={busy}
          title={label} aria-label={label} onClick={pauseResume}>
          <AppIcon name={paused ? "play" : "pause"} size={20} />
        </button>
        <button type="button" className="proofline-mic dictation-use" disabled={busy}
          title="Finish and fill question" aria-label="Finish and fill question"
          onClick={() => current.current?.end("finishing")}>
          <AppIcon name="up" size={22} />
        </button>
      </>}
    </div>
    <small role="status" className="mic-notice">{!Speech
      ? "Open in Google Chrome for dictation, or type your question."
      : message || "Use the mic to dictate. Chrome may process speech online."}</small>
  </>;
}
