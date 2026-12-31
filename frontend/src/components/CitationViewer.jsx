import AppIcon from "./AppIcon";
import { useNovaGuide } from "./Nova";
import React, { useState } from "react";
import "./CitationViewer.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function CitationViewer({ url, citationId }) {
  const [citation, setCitation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  useNovaGuide(error ? 12 : expanded ? 7 : 0);

  const verifyCitation = async () => {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/v1/open`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          url: url,
          slice_id: citationId
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Citation verification failed."
        );
      }

      if (!data.matches_saved_text || data.citation_id !== citationId) {
        throw new Error("Citation could not be verified.");
      }

      setCitation(data);
      setExpanded(true);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(citation.passage);
      setCopied(true);
      setError("");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy quotation.");
    }
  };

  const formatDate = (date) => {
    return date
      ? new Date(date.length === 10 ? date + "T00:00:00" : date).toLocaleDateString("en-US")
      : "Unknown";
  };

  return (
    <div className="citation-viewer">

      <button
        className="verify-button"
        onClick={verifyCitation}
        disabled={loading}
        aria-expanded={expanded}
      >
        <AppIcon name={loading ? "loading" : "shield"} className={loading ? "pl-spin" : ""} /> {loading
          ? "Verifying..."
          : expanded
          ? "Hide Citation"
          : "Verify Citation"}
      </button>

      {error && (
        <div className="citation-error" role="alert">
          <AppIcon name="alert" /> {error}
        </div>
      )}

      {expanded && citation && (
        <div className="verified-citation">

          <div className="verification-header">
            <span className="verified-label">
              <AppIcon name="check" size={16} /> Matches saved text
            </span>

            <button
              className="copy-quote-button"
              onClick={copyQuote}
            >
              <AppIcon name={copied ? "check" : "copy"} size={16} /> {copied ? "Copied" : "Copy quote"}
            </button>
          </div>

          <h4>{citation.title}</h4>

          <p className="pl-quote-label">Original quotation</p>
          <blockquote className="verified-quote">
            {citation.passage}
          </blockquote>

          <div className="citation-details">
            <div>
              <strong>Citation ID</strong>
              <span>{citation.citation_id}</span>
            </div>

            <div>
              <strong>Published</strong>
              <span>{formatDate(citation.published_at)}</span>
            </div>

            <div>
              <strong>Saved</strong>
              <span>{formatDate(citation.saved_at)}</span>
            </div>

            <div>
              <strong>Character Range</strong>
              <span>
                {citation.start_char} – {citation.end_char}
              </span>
            </div>
          </div>

          {/^https?:\/\//i.test(citation.url) && (
            <a
              href={citation.url}
              target="_blank"
              rel="noopener noreferrer"
              className="citation-source-link"
            >
              Open original source <AppIcon name="external" size={16} />
            </a>
          )}

        </div>
      )}
    </div>
  );
}

export default CitationViewer;
