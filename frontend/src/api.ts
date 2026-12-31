// All routes must use one configured origin. This also normalizes a trailing slash.
export const API_URL = (import.meta.env.VITE_API_URL?.trim() || "http://127.0.0.1:8000").replace(/\/+$/, "");
