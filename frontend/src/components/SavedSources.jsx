import React, { useEffect, useState } from "react";
import "./SavedSources.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function SavedSources() {
  const [sources, setSources] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [message, setMessage] = useState("");

  const fetchSources = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const allSources = [];
      const limit = 100;
      let offset = 0;

      while (true) {
        const response = await fetch(
          `${API_URL}/v1/sources?limit=${limit}&offset=${offset}`
        );

        if (!response.ok) {
          throw new Error(
            `Unable to retrieve sources (${response.status}).`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected source response.");
        }

        allSources.push(...data);

        if (data.length < limit) break;

        offset += limit;
      }

      setSources(allSources);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  const deleteSource = async (source) => {
    const confirmed = window.confirm(
      `Permanently delete "${source.title || source.url}" and its saved passages?`
    );

    if (!confirmed) return;

    setDeleting(source.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/v1/sources/${encodeURIComponent(source.id)}`,
        {
          method: "DELETE"
        }
      );

      if (!response.ok) {
        throw new Error(
          `Unable to delete source (${response.status}).`
        );
      }

      setSources((previous) =>
        previous.filter((item) => item.id !== source.id)
      );

      setMessage("Source deleted successfully.");

    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Unknown";

    const value = date.length === 10
      ? new Date(`${date}T00:00:00`)
      : new Date(date);

    return value.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  const filteredSources = sources.filter((source) => {
    const keyword = search.trim().toLowerCase();

    return (
      (source.title || "").toLowerCase().includes(keyword) ||
      (source.url || "").toLowerCase().includes(keyword)
    );
  });

  const totalCharacters = sources.reduce(
    (total, source) => total + (source.chars || 0),
    0
  );

  return (
    <main className="library-page">

      <div className="library-container">

        <nav className="library-nav">
          <a href="/search.html" className="library-brand">
            Proofline
          </a>

          <div className="library-links">
            <a href="/search.html">Search</a>
            <a href="/saved-sources.html" className="active-link">
              Saved Sources
            </a>
          </div>
        </nav>

        <header className="library-header">
          <div>
            <h1>Saved Sources</h1>
            <p>Manage your research and collected evidence.</p>
          </div>

          <button
            className="library-refresh"
            onClick={fetchSources}
            disabled={loading || deleting !== null}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </header>

        <section className="library-stats">

          <div className="library-stat">
            <span>Total Sources</span>
            <strong>{sources.length}</strong>
          </div>

          <div className="library-stat">
            <span>Extracted Characters</span>
            <strong>{totalCharacters.toLocaleString()}</strong>
          </div>

          <div className="library-stat">
            <span>Matching Sources</span>
            <strong>{filteredSources.length}</strong>
          </div>

        </section>

        <div className="library-search">
          <input
            type="search"
            placeholder="Search saved sources by title or URL..."
            aria-label="Search saved sources"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {error && (
          <div className="library-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="library-success" role="status">
            {message}
          </div>
        )}

        {loading && (
          <div className="library-loading" role="status">
            <div className="library-spinner"></div>
            Loading saved sources...
          </div>
        )}

        {!loading && !error && sources.length === 0 && (
          <div className="library-empty">
            <h2>No saved sources yet</h2>

            <p>
              Search the web and inspect a result to save evidence.
            </p>

            <a href="/search.html" className="library-start">
              Start Searching
            </a>
          </div>
        )}

        {!loading &&
          sources.length > 0 &&
          filteredSources.length === 0 && (
            <div className="library-empty">
              <h2>No matching sources</h2>
              <p>Try another title or URL.</p>
            </div>
          )}

        {!loading && (
          <section className="library-grid">

            {filteredSources.map((source) => (
              <article
                className="library-card"
                key={source.id}
              >

                <div className="library-card-header">
                  <span className="saved-badge">
                    Saved
                  </span>

                  <span className="library-date">
                    {formatDate(source.created_at)}
                  </span>
                </div>

                <h3>
                  {source.title || "Untitled Source"}
                </h3>

                <p className="library-url">
                  {source.url}
                </p>

                <div className="library-metadata">

                  <div>
                    <span>Published</span>
                    <strong>
                      {formatDate(source.published_at)}
                    </strong>
                  </div>

                  <div>
                    <span>Characters</span>
                    <strong>
                      {(source.chars || 0).toLocaleString()}
                    </strong>
                  </div>

                </div>

                <div className="library-card-actions">

                  {/^https?:\/\//i.test(source.url) && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="library-open"
                    >
                      Open Source ↗
                    </a>
                  )}

                  <button
                    className="library-delete"
                    onClick={() => deleteSource(source)}
                    disabled={deleting !== null}
                  >
                    {deleting === source.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>

                </div>

              </article>
            ))}

          </section>
        )}

      </div>
    </main>
  );
}

export default SavedSources;
