import { useEffect, useId, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { selectNovaEvent } from "./NovaPolicy";

// Store lives only in this SPA session. No research questions or user state are
// transmitted to an assistant service. Sources unregister on unmount/collapse.
const events = new Map();
const listeners = new Set();
let snapshot = [];
let revision = 0;
const empty = [];
function publish() {
  snapshot = [...events.values()];
  for (const fn of listeners) fn();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const getSnapshot = () => snapshot;
const getServerSnapshot = () => empty;

export function useNovaGuide(event, facts = {}) {
  const token = useId();
  const { pathname } = useLocation();
  const payload = JSON.stringify(facts || {});
  useEffect(() => {
    if (!event) return;
    events.set(token, { token, pathname, event, facts: JSON.parse(payload), revision: ++revision, startedAt: Date.now() });
    publish();
    return () => {
      if (events.delete(token)) publish();
    };
  }, [event, pathname, payload, token]);
}
export function useNovaEvent(pathname) {
  const active = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return selectNovaEvent(active, pathname);
}
