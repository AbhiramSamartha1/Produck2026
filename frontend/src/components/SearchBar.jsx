import React, { useState } from "react";
import "./SearchBar.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function SearchBar() {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("general");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!query.trim() || loading) return;

    setLoading(true);
    setError("");
    setResults([]);
    setSearched(false);

    try {
      const response = await fetch(`${API_URL}/v1/find`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: query.trim(),
          role,
          freshness: "any",
          limit: 5
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `Search failed (${response.status})`
        );
      }

      setResults(data.results || []);
      setSearched(true);

    } catch (err) {
      setError(err.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="search-page">
      <div className="search-container">

        <header className="search-header">
          <h1>Proofline</h1>
          <p>Search the web. Discover evidence.</p>
        </header>

        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="What would you like to research?"
            aria-label="Search query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
          />

          <select
            aria-label="Research role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="general">General</option>
            <option value="engineering">Engineering</option>
            <option value="security">Security</option>
            <option value="sales">Sales</option>
          </select>

          <button
            type="submit"
            disabled={loading || !query.trim()}
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {loading && (
          <div className="search-loading" role="status">
            <div className="search-spinner"></div>
            Searching the web...
          </div>
        )}

        {error && (
          <div className="search-error" role="alert">
            {error}
          </div>
        )}

        {searched && (
          <section className="search-results">
            <h2>{results.length} results found</h2>

            {results.map((result, index) => (
              <article
                className="result-card"
                key={`${result.url}-${index}`}
              >
                <span className="result-number">
                  {index + 1}
                </span>

                <h3>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {result.title || result.url}
                  </a>
                </h3>

                <div className="result-url">
                  {result.url}
                </div>

                <p>{result.snippet}</p>

              </article>
            ))}
          </section>
        )}

      </div>
    </main>
  );
}

export default SearchBar;
