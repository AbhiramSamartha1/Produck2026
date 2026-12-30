import React, { useEffect, useRef, useState } from "react";

export default function VoiceInput({ api, disabled, onText, onBusy }) {
  const [state, setState] = useState("");
  const [notice, setNotice] = useState("");
  const current = useRef(null);
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [provider, setProvider] = useState(Speech ? "browser" : "eleven");

  function close(job, message = "") {
    if (!job || current.current !== job) return;
    current.current = null;
    clearTimeout(job.timer);
    job.controller.abort();
    job.stop?.();
    job.stream?.getTracks().forEach(track => track.stop());
    setState(""); setNotice(message); onBusy(false);
  }

  useEffect(() => () => {
    const job = current.current;
    current.current = null;
    if (job) {
      clearTimeout(job.timer);
      job.controller.abort();
      job.stop?.();
      job.stream?.getTracks().forEach(track => track.stop());
    }
  }, []);

  function accept(job, value) {
    if (current.current !== job) return;
    const text = value?.trim();
    if (!text) return close(job, "No speech detected. Try again.");
    if (text.length > 350) return close(job, "Please record a shorter question (350 characters maximum).");
    onText(text);
    close(job, "Review your question before submitting.");
  }

  async function start() {
    if (current.current || disabled) return;
    const job = { controller: new AbortController() };
    current.current = job;
    onBusy(true); setState("Starting…"); setNotice("");
    job.timer = setTimeout(() => close(job, "Microphone timed out."), 30000);
    try {
      if (provider === "browser") {
        const rec = new Speech();
        rec.lang = "en-US";
        rec.onresult = e => accept(job, e.results[0][0].transcript);
        rec.onerror = e => close(job, "Dictation failed (" + e.error + "). Check permissions or try ElevenLabs.");
        rec.onend = () => close(job, "No speech detected.");
        job.stop = () => rec.abort();
        rec.start();
        setState("Listening…");
        return;
      }
      const status = await fetch(api + "/v1/voice/status", { signal: job.controller.signal });
      if (!status.ok || !(await status.json()).configured) throw Error("Configure ElevenLabs on the backend first.");
      if (current.current !== job) return;
      if (!window.MediaRecorder || !navigator.mediaDevices) throw Error("Use HTTPS or localhost in a supported browser.");
      const mimeType = ["audio/webm","audio/mp4","audio/ogg"].find(t => MediaRecorder.isTypeSupported(t));
      if (!mimeType) throw Error("Audio recording format unsupported.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (current.current !== job) return stream.getTracks().forEach(t => t.stop());
      job.stream = stream;
      const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 });
      const chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onerror = () => close(job, "Recording failed.");
      job.stop = () => { if (rec.state !== "inactive") rec.stop(); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (current.current !== job) return;
        clearTimeout(job.timer);
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size || blob.size > 2097152) return close(job, "Try a shorter recording.");
        setState("Transcribing…");
        job.timer = setTimeout(() => close(job, "Transcription timed out."), 55000);
        try {
          const res = await fetch(api + "/v1/voice/transcribe", {
            method: "POST", body: blob, signal: job.controller.signal
          });
          const data = await res.json();
          if (!res.ok) throw Error(data.detail || "Transcription failed.");
          accept(job, data.text);
        } catch (err) { close(job, err.message); }
      };
      rec.start();
      setState("Recording");
      clearTimeout(job.timer);
      job.timer = setTimeout(() => close(job, "30 seconds reached. Try a shorter question."), 30000);
    } catch (err) { close(job, err.message); }
  }

  return <div className="pl-tools">
    <select aria-label="Voice provider" value={provider} disabled={disabled || !!state}
      onChange={e => { setProvider(e.target.value); setNotice(""); }}>
      {Speech && <option value="browser">Browser dictation</option>}
      <option value="eleven">ElevenLabs</option>
    </select>
    {!state && <button type="button" disabled={disabled} onClick={start}>🎙 Speak question</button>}
    {state === "Recording" && <button type="button" onClick={() => current.current?.stop?.()}>Stop &amp; transcribe</button>}
    {state && <button type="button" onClick={() => close(current.current, "Cancelled.")}>Cancel</button>}
    <small role="status">{state || notice || (provider === "eleven"
      ? "Up to 30 seconds. Stop & transcribe sends audio to ElevenLabs."
      : "Your browser may process speech online. Dictation replaces the question.")}</small>
  </div>;
}
