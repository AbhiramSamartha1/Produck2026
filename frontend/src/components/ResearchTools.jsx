import DeleteConfirm, { HistoryActions } from "./DeleteConfirm";
import React, { useState } from "react";
import { createPortal } from "react-dom";
import "./ResearchTools.css";
import { useNavigate } from "react-router-dom";

const KEY = "proofline.history.v1";
function readHistory() {
  const data = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (!Array.isArray(data)) throw Error();
  return data.filter(r => r?.question && r.local_report && Array.isArray(r.web_results));
}

export function useHistoryStore() {
  const [entries, setEntries] = useState(() => {
    try { return readHistory(); } catch { return []; }
  });
  const [notice, setNotice] = useState("");
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(KEY + ".off") !== "yes"; } catch { return false; }
  });
  function toggle(value) {
    setEnabled(value);
    try { localStorage.setItem(KEY + ".off", value ? "no" : "yes"); }
    catch { setNotice("Could not save your preference."); }
  }
  function save(rows) {
    try {
      localStorage.setItem(KEY, JSON.stringify(rows));
      setEntries(rows);
      setNotice("");
    } catch { setNotice("History could not be saved. Free browser storage or delete old reports."); }
  }
  function record(data) {
    const row = {...data, reportTime: new Date().toISOString()};
    if (enabled) {
      try { save([row, ...readHistory()].slice(0, 15)); }
      catch { setNotice("Browser history is unavailable."); }
    }
    return row;
  }
  return { entries, notice, enabled, toggle, save, record };
}

export function AwayHistory() {
  const store = useHistoryStore();
  const navigate = useNavigate();
  return <History store={store} disabled={false}
    restore={row => navigate("/", { state: { reportTime: row.reportTime } })} />;
}

const PAGE_SIZE = 8;

function QuackTrio() {
  return <span className="pl-ducks" aria-hidden="true">
    {[0, 1, 2].map(i => (
      <svg key={i} viewBox="0 0 50 40" width="45" height="36" fill="none"
        stroke="#392949" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="19" cy="36" rx="14" ry="1.5" fill="#d4cefa" stroke="none"/>
        <path d="M4 18q5 4 12 2C10 8 23 1 31 7q7 5 2 14c4 9-3 14-14 14C9 35 3 30 4 18Z" fill={["#ffcf4a","#ffe685","#ffc046"][i]}/>
        <path d="M9 23q8 4 12-1c5 8-9 12-12 1Z" fill="#ffb72d"/>
        <circle cx="28" cy="12" r="2.1" fill="#302539" stroke="none"/>
        <circle cx="28.6" cy="11.4" r=".65" fill="white" stroke="none"/>
        <ellipse cx="23" cy="17" rx="3" ry="1.75" fill="#f59669" stroke="none"/>
        <path className="pl-bill-bottom" d="M32 17h10q-1 5-9 3Z" fill="#f47a29"/>
        <path className="pl-bill-top" d="M32 17l2-4q2 2 6 1l3 3Z" fill="#ff9c32"/>
        <path className="pl-quack-lines" d="M43 10l3-3m0 9h3m-6 6 3 3" stroke="#6750cf" strokeWidth="2"/>
      </svg>
    ))}
  </span>;
}

export function History({ store, restore, disabled }) {
  const [pending, setPending] = useState(null);
  const dialog = React.useRef(null);
  const filterInput = React.useRef(null);
  const [slot, setSlot] = useState(null);
  React.useEffect(() => { setSlot(document.getElementById("history-slot")); }, []);
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [quacking, setQuacking] = useState(false);
  const timer = React.useRef(null);
  const focusNext = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function resetList(value) {
    clearTimeout(timer.current);
    timer.current = null;
    focusNext.current = null;
    setQuacking(false);
    setLimit(PAGE_SIZE);
    setFilter(value);
    if (dialog.current) dialog.current.scrollTop = 0;
  }

  function loadMore() {
    if (timer.current !== null) return;
    setQuacking(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      focusNext.current = limit;
      setLimit(n => n + PAGE_SIZE);
      setQuacking(false);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 250 : 1150);
  }

  React.useLayoutEffect(() => {
    if (focusNext.current === null) return;
    const next = dialog.current?.querySelectorAll(".pl-row")[focusNext.current];
    focusNext.current = null;
    next?.querySelector("button")?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "nearest" });
  }, [limit]);

  const rows = store.entries.filter(row => row.question.toLowerCase().includes(filter.trim().toLowerCase()));
  if (!slot) return null;
  return createPortal(<>
    <button type="button" className="pl-history-button" aria-haspopup="dialog"
      aria-label="Research history" title="Research history"
      onClick={() => { dialog.current.showModal(); filterInput.current.focus(); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 5v5h5M3.3 10a9 9 0 1 1 2.1 8.1M12 7v5l3.5 2"/>
      </svg>
      <span>Research history</span>
    </button>
    <dialog ref={dialog} aria-labelledby="pl-history-title" className="pl-history"
      onClose={() => resetList("")} onClick={e => {
        if (e.target === e.currentTarget) dialog.current.close();
      }}>
      <div className="pl-history-inner">
      <div className="pl-history-heading">
        <h2 id="pl-history-title">Research history ({store.entries.length})</h2>
        <button type="button" aria-label="Close research history" onClick={() => dialog.current.close()}>×</button>
      </div>
    <label><input type="checkbox" disabled={disabled} checked={store.enabled}
      onChange={e => store.toggle(e.target.checked)} /> Keep the last 15 reports in this browser</label>
    {store.notice && <p role="alert">{store.notice}</p>}
      <p>Opening a snapshot uses no web searches. Removing it leaves PostgreSQL sources unchanged.</p>
      <div className="pl-tools">
        <input ref={filterInput} type="search" aria-label="Search history" placeholder="Find a question" value={filter}
          onChange={e => resetList(e.target.value)} />
        <button type="button" className="pl-clear-all"
          title="Clear all research history" aria-label="Clear all research history"
          disabled={disabled || !store.entries.length}
          onClick={() => setPending({ all: true })}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d="M3 4v6h6M3.4 9.7A9 9 0 0 1 21 11M3.4 14A9 9 0 0 0 12 21M12 7v5l2 1"/>
            <path d="m16 16 5 5m0-5-5 5" strokeWidth="2.3"/>
          </svg>
        </button>
      </div>
      {!rows.length && <p>No matching reports.</p>}
      {rows.slice(0, limit).map(row => <div className="pl-row" key={row.reportTime}>
        <button disabled={disabled} onClick={() => { dialog.current.close(); restore(row); }}>
          {row.question}<small>{new Date(row.reportTime).toLocaleString()}</small>
        </button>
        <HistoryActions question={row.question} disabled={disabled}
          onDelete={() => setPending({ row })} />
      </div>)}
      {rows.length > limit && <button type="button" className="pl-more-reports"
        onClick={loadMore} disabled={quacking || disabled}
        aria-label={quacking ? "Loading more reports" : "Load more reports"}>
        {quacking ? <QuackTrio /> : <>Load More
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg></>}
      </button>}
      {rows.length > PAGE_SIZE && <div className="pl-history-count" role="status">
        {quacking ? "Loading older reports…" : "Showing " + Math.min(limit, rows.length) + " of " + rows.length}
      </div>}
      </div>
    </dialog>
    {pending && <DeleteConfirm
      title={pending.all ? "Clear research history?" : "Delete this report?"}
      item={pending.all ? "All reports in this browser" : pending.row.question}
      description="This cannot be undone. Your saved sources will stay in the library."
      action={pending.all ? "Clear history" : "Delete"}
      onCancel={() => setPending(null)}
      onConfirm={() => {
        if (pending.all) resetList("");
        store.save(pending.all ? [] : store.entries.filter(r => r.reportTime !== pending.row.reportTime));
        setPending(null);
        requestAnimationFrame(() => filterInput.current?.focus());
      }}
    />}
  </>, slot);
}

export function Report({ data }) {
  const report = data.local_report;
  const ai = data.ai_answer;
  const warnings = [...new Set([...(report.warnings || []), ...(data.warnings || []),
    data.web_error, ...(data.extraction_errors || []).map(e => e.error)].filter(Boolean))];
  return <>
    <div className="pl-tools">
      <button onClick={() => window.print()}>Print / Save as PDF</button>
      <small>Report from {new Date(data.reportTime).toLocaleString()}</small>
    </div>
    {createPortal(<article className="pl-print">
      <header>PROOFLINE · RESEARCH REPORT</header>
      <h1>{data.question}</h1>
      <p>Researched {new Date(data.reportTime).toLocaleString()} · Exported {new Date().toLocaleDateString()}</p>
      <h2>Evidence summary</h2>
      <p>{report.summary}</p>
      {ai?.status === "ready" ? <>
        <h2>AI interpretation · {ai.model}</h2>
        {ai.claims.map((c,i) => <section key={i}>
          <p>{c.text} [{c.citation_id}]</p>
          <blockquote>{c.quote}</blockquote>
        </section>)}
        <p>Quotation matching does not establish the accuracy of the interpretation.</p>
      </> : <p>{ai?.message || "No generated answer available."}</p>}
      <h2>Saved evidence ({report.evidence.length})</h2>
      {report.evidence.map(e => <section key={e.citation_id}>
        <h3>{e.title} · {e.citation_id}</h3>
        <p>{e.url}</p>
        <p>Published {e.published_at || "date unknown"} · {e.freshness} · {e.match_role}</p>
        <blockquote>{e.passage}</blockquote>
        {e.warnings?.map((w,i) => <p key={i}>{w}</p>)}
      </section>)}
      {warnings.length > 0 && <><h2>Limitations</h2>{warnings.map(w => <p key={w}>{w}</p>)}</>}
      {data.web_results.length > 0 && <><h2>Discovery links · not evidence on their own</h2>
        {data.web_results.map((r,i) => <p key={i}>{r.title} — {r.url}</p>)}</>}
    </article>, document.body)}
  </>;
}
