import React, { useEffect, useRef, useState } from "react";
import "./Microphone.css";

export default function VoiceInput({ disabled, onText, onBusy }) {
  const current = useRef(null);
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
      clearTimeout(job.timeout);
      job.rec.abort();
    }
  }, []);

  function toggle() {
    if (current.current) {
      current.current.rec.stop();
      return;
    }
    if (!Speech || disabled) return;
    const job = { rec: new Speech() };
    current.current = job;
    const rec = job.rec;
    rec.lang = "en-US";
    rec.continuous = false;
    rec.interimResults = false;

    function finish(message, text) {
      if (current.current !== job) return;
      current.current = null;
      clearTimeout(job.timeout);
      if (text) onText(text);
      onBusy(false);
      setActive(false);
      setMessage(message);
    }

    rec.onstart = () => {
      if (current.current === job) setMessage("Listening… Tap the microphone again to finish.");
    };
    rec.onresult = e => {
      const text = e.results[0][0].transcript.trim();
      if (!text) return finish("No speech detected. Try again.");
      if (text.length > 350) return finish("Use a shorter question (350 characters maximum).");
      finish("Review your question before submitting.", text);
    };
    rec.onerror = e => {
      const messages = {
        "not-allowed": "Allow microphone access in Chrome site settings, then try again.",
        "audio-capture": "Check your microphone connection.",
        "no-speech": "No speech detected. Try again.",
        network: "Speech service unavailable. Check your connection or type your question."
      };
      finish(messages[e.error] || "Dictation stopped. Try again or type your question.");
    };
    rec.onend = () => finish("Dictation stopped. Your question is unchanged.");
    onBusy(true);
    setActive(true);
    setMessage("Starting microphone…");
    job.timeout = setTimeout(() => {
      finish("Dictation timed out. Please try again.");
      rec.abort();
    }, 45000);
    try { rec.start(); }
    catch { finish("Could not start the microphone. Try again."); }
  }

  const label = active ? "Finish dictation" : "Dictate a question in Google Chrome";
  return <>
    <button className="proofline-mic" type="button" disabled={disabled || !Speech}
      aria-label={label} aria-pressed={active} title={label} onClick={toggle}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <rect x="8.5" y="2" width="7" height="12.5" rx="3.5" fill="currentColor" fillOpacity=".18"/>
        <path d="M5 10.5v.5a7 7 0 0 0 14 0v-.5M12 18v4m-3 0h6"/>
      </svg>
    </button>
    <small role="status" className="mic-notice">{!Speech
      ? "Open in Google Chrome for dictation, or type your question."
      : message || "Dictation replaces the question. Chrome may process speech online."}</small>
  </>;
}
