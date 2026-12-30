import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./DeleteConfirm.css";

function Trash() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7"/>
  </svg>;
}

export function HistoryActions({ question, disabled, onDelete }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  return <div className="pl-actions" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e => {
    if (open && e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      trigger.current.focus();
    }
  }}>
    <button type="button" ref={trigger} className="pl-more" disabled={disabled}
      aria-label={"Options for " + question} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>•••</button>
    <div id={id} hidden={!open}>
      <button type="button" className="pl-delete-action" disabled={disabled} onClick={() => {
        setOpen(false);
        trigger.current.focus();
        onDelete();
      }}><Trash /> Delete</button>
    </div>
  </div>;
}

export default function DeleteConfirm({ title, item, description, action = "Delete", onCancel, onConfirm }) {
  const modal = useRef(null);
  const cancel = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    const node = modal.current;
    node.showModal();
    cancel.current.focus();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog className="pl-confirm" ref={modal} aria-labelledby={id} aria-describedby={id + "-body"}
      onCancel={e => { e.preventDefault(); onCancel(); }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="pl-confirm-body">
        <h2 id={id}>{title}</h2>
        <div id={id + "-body"}>
          <strong>{item}</strong>
          <p>{description}</p>
        </div>
        <div className="pl-confirm-footer">
          <button type="button" ref={cancel} onClick={onCancel}>Cancel</button>
          <button type="button" className="pl-danger" onClick={onConfirm}><Trash /> {action}</button>
        </div>
      </div>
    </dialog>, document.body
  );
}
