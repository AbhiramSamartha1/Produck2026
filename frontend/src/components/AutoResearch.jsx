import { useNovaGuide } from "./Nova";
import React, { useState } from "react";
import SearchResultCard from "./SearchResultCard";
import CitationViewer from "./CitationViewer";
import AIAnswer from "./AIAnswer";
import "./AutoResearch.css";
import { useLocation, useNavigate } from "react-router-dom";
import VoiceInput from "./VoiceInput";
import { History, Report, useHistoryStore } from "./ResearchTools";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function AutoResearch() {
  const store = useHistoryStore();
  const location = useLocation();
  const navigate = useNavigate();
  React.useEffect(() => {
    const time = location.state?.reportTime;
    if (!time) return;
    const row = store.entries.find(entry => entry.reportTime === time);
    if (row) restore(row);
    navigate("/", { replace: true, state: null });
  }, [location.state, navigate, store.entries]);
  const [speaking, setSpeaking] = useState(false);
  const [snapshot, setSnapshot] = useState(false);
  function restore(row) {
    setError("");
    setQuestion(row.question);
    setResearch(row);
    setSnapshot(true);
    requestAnimationFrame(() => document.querySelector(".research-output")?.scrollIntoView({ block: "start" }));
    setAllowWeb(false);
    setAutoExtract(false);
  }
  const [question, setQuestion] = useState("");
  const [research, setResearch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [allowWeb, setAllowWeb] = useState(true);
  const [autoExtract, setAutoExtract] = useState(true);
  useNovaGuide(speaking ? 13 : loading ? 10 : error || research?.web_error ? 12 :
    snapshot ? 16 : !research ? 1 : research.local_report.evidence.length ? 11 :
    research.web_results.length ? 6 : 9);

  const handleResearch = async (event) => {
    event.preventDefault();

    if (question.trim().length < 3 || loading || speaking) return;

    setLoading(true);
    setError("");
    setResearch(null);

    try {
      const response = await fetch(`${API_URL}/v1/research`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: question.trim(),
          role: "general",
          freshness: "any",
          limit: 5,
          allow_web: allowWeb,
          auto_extract: allowWeb && autoExtract
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `Research failed (${response.status})`
        );
      }

      setSnapshot(false);
      setResearch(store.record(data));

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="research-page">

      <div className="research-container">

        <header className="research-intro">
          <div className="research-badge">
            POWERED BY PRODUCK
          </div>

          <h1>
            Ask anything.
            <br />
            <span>Explore the evidence.</span>
          </h1>

          <p>
            Search saved knowledge and discover new sources
            automatically when more evidence is needed.
          </p>
        </header>

        <form
          className="research-form"
          onSubmit={handleResearch}
        >

          <label htmlFor="research-question">
            What would you like to know?
          </label>

          <div className="research-input-row">

            <div className="question-entry">
            <input
              id="research-question"
              type="text"
              value={question}
              placeholder="Ask a research question..."
              onChange={(e) => setQuestion(e.target.value)}
              minLength={3}
              maxLength={350}
              disabled={loading || speaking}
              required
            />
            <VoiceInput disabled={loading} onText={setQuestion} onBusy={setSpeaking} />
            </div>

            <button
              type="submit"
              disabled={loading || speaking || question.trim().length < 3}
            >
              {loading ? "Researching..." : "Ask Proofline ↗"}
            </button>

          </div>

          <label className="research-toggle">
            <input
              type="checkbox"
              checked={allowWeb}
              disabled={loading}
              onChange={(e) => setAllowWeb(e.target.checked)}
            />

            Search the web through Produck when saved
            evidence is insufficient
          </label>

          {allowWeb && (
            <label className="research-toggle">
              <input
                type="checkbox"
                checked={autoExtract}
                disabled={loading}
                onChange={(e) => setAutoExtract(e.target.checked)}
              />
              Automatically extract and save up to 3 web sources
            </label>
          )}

          {allowWeb && (
            <p className="research-privacy">
              Your question may be sent to Tavily through Produck.
            </p>
          )}

        </form>
        <History store={store} restore={restore} disabled={loading || speaking} />

        {loading && (
          <div className="research-loading" role="status">
            <div className="research-spinner"></div>
            <p>
              {allowWeb && autoExtract
                ? "Researching sources and preparing your AI answer..."
                : "Reviewing evidence and preparing your answer..."}
            </p>
          </div>
        )}

        {error && (
          <div className="research-error" role="alert">
            {error}
          </div>
        )}

        {research && (
          <section className="research-output">

            <h2>{research.question}</h2>

            {snapshot && <p className="research-warning">Saved snapshot. Web search is off. Run a new search for fresh results.</p>}
            <AIAnswer key={research.reportTime} answer={research.ai_answer} />

            <div className="research-statistics">

              <div>
                <strong>
                  {research.local_report.evidence.length}
                </strong>
                <span>Saved passages</span>
              </div>

              <div>
                <strong>
                  {research.web_results.length}
                </strong>
                <span>Web results</span>
              </div>

            </div>

            {research.extraction_attempts > 0 && (
              <div className="auto-extract-panel">

                <h3>Automatic Evidence Collection</h3>

                <div className="extraction-stats">

                  <div>
                    <strong>{research.extraction_attempts}</strong>
                    <span>Sources attempted</span>
                  </div>

                  <div>
                    <strong>{research.sources_saved}</strong>
                    <span>Sources saved</span>
                  </div>

                  <div>
                    <strong>{research.extraction_errors.length}</strong>
                    <span>Extraction errors</span>
                  </div>

                </div>

                {research.extracted_sources.map((source) => (
                  <div
                    className="extracted-source-item"
                    key={source.source_id}
                  >
                    <div>
                      <strong>{source.title}</strong>
                      <p>
                        {source.extract_chars.toLocaleString()} characters
                        · {source.passage_count} matching passages
                      </p>
                    </div>

                    <span className="extracted-label">
                      ✓ Saved
                    </span>
                  </div>
                ))}

                {research.extraction_errors.map((item, index) => (
                  <p className="research-warning" key={index}>
                    {item.url} — {item.error}
                  </p>
                ))}

              </div>
            )}

            <p className="research-summary">
              {research.local_report.summary}
            </p>

            {research.local_report.evidence.map((item) => (
              <article
                className="research-passage"
                key={research.reportTime + item.citation_id}
              >

                <h3>{item.title}</h3>

                <blockquote>
                  {item.passage}
                </blockquote>

                <CitationViewer
                  url={item.url}
                  citationId={item.citation_id}
                />

              </article>
            ))}

            {research.local_report.warnings.map((warning, i) => (
              <p className="research-warning" key={i}>
                {warning}
              </p>
            ))}

            {research.web_error && (
              <div className="research-error">
                {research.web_error}
              </div>
            )}

            {!snapshot && research.web_results.length > 0 && (
              <>
                <div className="research-web-heading">
                  <h2>Discovered web sources</h2>
                  <p>
                    Additional web results are available below.
                    You can inspect individual sources manually.
                  </p>
                </div>

                {research.web_results.map((result, index) => (
                  <SearchResultCard
                    key={`${result.url}-${index}`}
                    result={result}
                    index={index}
                  />
                ))}
              </>
            )}

            {research.mode === "no_results" && (
              <p className="research-warning">
                No additional web sources were found.
                Try rephrasing your question.
              </p>
            )}

            {research.warnings.map((warning, index) => (
              <p className="research-warning" key={index}>
                {warning}
              </p>
            ))}

            <Report data={research} />
          </section>
        )}

      </div>

    </main>
  );
}

export default AutoResearch;
