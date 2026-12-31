import AppIcon from "./AppIcon";
import { API_URL } from "../api";
import { useNovaGuide } from "./Nova";
import React, { useState } from "react";
import "./SearchResultCard.css";
import CitationViewer from "./CitationViewer";

function SearchResultCard({ result, index }) {
  const [inspection, setInspection] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  useNovaGuide(loading ? 10 : error ? 12 : expanded && inspection ? (inspection.evidence.length ? 7 : 9) : 0);

  const handleInspect = async () => {
    if (loading) return;

    if (inspection) {
      setExpanded(!expanded);
      return;
    }

    if (!result.inspect) {
      setError("Inspection information is missing. Search again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/v1/inspect`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(result.inspect)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `Inspection failed (${response.status})`
        );
      }

      if (!Array.isArray(data.evidence)) {
        throw new Error("Unexpected evidence response.");
      }

      setInspection(data);
      setExpanded(true);

    } catch (err) {
      setError(err.message || "Unable to extract evidence.");
    } finally {
      setLoading(false);
    }
  };

  const safeUrl = /^https?:\/\//i.test(result.url || "")
    ? result.url
    : null;

  return (
    <article className="source-card">

      <div className="source-header">
        <span className="source-rank">
          {index + 1}
        </span>

        <div className="source-info">
          <h3>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {result.title || result.url}
            </a>
          </h3>

          {result.date_hint && <small>Source date · <time dateTime={result.date_hint}>{result.date_hint}</time></small>}
          <div className="source-link">
            {result.url}
          </div>
        </div>
      </div>

      <p className="source-description">
        {result.snippet}
      </p>

      <div className="source-actions">
        <button
          className="inspect-button"
          onClick={handleInspect}
          disabled={loading}
          aria-expanded={expanded}
        >
          <AppIcon name={loading ? "loading" : "document"} className={loading ? "pl-spin" : ""} /> {loading
            ? "Extracting evidence..."
            : inspection && expanded
            ? "Hide Evidence"
            : inspection
            ? "Show Evidence"
            : "Inspect Evidence"}
        </button>

        {safeUrl && (
          <a
            className="visit-source"
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Visit source <AppIcon name="external" size={16} />
          </a>
        )}
      </div>

      {loading && (
        <div className="extraction-loader" role="status">
          <AppIcon name="loading" size={22} className="pl-spin" />
          Reading source and extracting passages...
        </div>
      )}

      {error && (
        <div className="inspection-error" role="alert">
          <AppIcon name="alert" /> {error}
        </div>
      )}

      {expanded && inspection && (
        <section className="extracted-evidence">

          <div className="extraction-heading">
            <h4><AppIcon name="document" /> Extracted evidence</h4>
            <span className="passage-count">
              {inspection.evidence.length} {inspection.evidence.length === 1 ? "passage" : "passages"}
            </span>
          </div>

          <p className="extraction-summary">
            {inspection.summary}
          </p>

          {inspection.evidence.length === 0 && (
            <p>No matching evidence found.</p>
          )}

          {inspection.evidence.map((item) => (
            <div
              className="passage-card"
              key={item.citation_id}
            >
              <div className="passage-header">
                <span className="citation-badge">
                  {item.citation_id}
                </span>

                {item.freshness && (
                  <span className="freshness-badge">
                    {item.freshness.replaceAll("_", " ")}
                  </span>
                )}
              </div>

              <blockquote>
                {item.passage}
              </blockquote>

              <div className="passage-position">
                Characters {item.start_char} – {item.end_char}
              </div>

              <CitationViewer
                url={inspection.url}
                citationId={item.citation_id}
              />

              {item.warnings?.map((warning, i) => (
                <p className="extraction-warning" key={i}>
                  <AppIcon name="alert" size={16} /> {warning}
                </p>
              ))}
            </div>
          ))}

          {inspection.warnings?.map((warning, i) => (
            <div className="extraction-warning" key={i}>
              <AppIcon name="alert" size={16} /> {warning}
            </div>
          ))}

        </section>
      )}

    </article>
  );
}

export default SearchResultCard;
