import AppIcon from "./AppIcon";
import React, { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./DeleteConfirm.css";

function Trash() {
  return <AppIcon name="trash" size={17} />;
}


export function HistoryActions({ question, disabled, onDelete }) {
  return (
    <div className="pl-actions">
      <button
        type="button"
        className="history-trash-button"
        disabled={disabled}
        onClick={onDelete}
        aria-label={"Delete " + question}
        title="Delete research"
      >
        <Trash />
      </button>
    </div>
  );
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
        <h2 id={id}><AppIcon name="alert" size={22} /> {title}</h2>
        <div id={id + "-body"}>
          <strong>{item}</strong>
          <p>{description}</p>
        </div>
        <div className="pl-confirm-footer">
          <button type="button" ref={cancel} onClick={onCancel}><AppIcon name="close" size={16} /> Cancel</button>
          <button type="button" className="pl-danger" onClick={onConfirm}><Trash /> {action}</button>
        </div>
      </div>
    </dialog>, document.body
  );
}
