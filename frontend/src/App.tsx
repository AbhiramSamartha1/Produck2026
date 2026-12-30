import { FormEvent, useState } from 'react'

type Evidence = {
  citation_id: string
  source_id: string
  title: string
  url: string
  published_at: string | null
  freshness: string
  passage: string
  score: number
  warnings: string[]
}

type Answer = {
  question: string
  summary: string
  evidence: Evidence[]
  warnings: string[]
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export default function App() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!question.trim()) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/v1/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question, limit: 8 }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(body.detail ?? `Request failed (${response.status})`)
      }
      setAnswer(await response.json())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not reach the API')
      setAnswer(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Proofline home"><span className="brand-mark">P</span> proofline</a>
        <span className="status"><i /> evidence search</span>
      </header>

      <section className="intro">
        <p className="kicker">Search with receipts</p>
        <h1>Get the answer.<br /><span>Keep the evidence.</span></h1>
        <p className="lede">Ask across your indexed sources. Proofline brings back the passage, its source, and how fresh it is.</p>
      </section>

      <form className="search-box" onSubmit={search}>
        <label htmlFor="question">What do you need to know?</label>
        <div className="search-row">
          <input id="question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about your sources…" />
          <button type="submit" disabled={busy || !question.trim()}>{busy ? 'Searching…' : 'Find evidence'} <span aria-hidden="true">↗</span></button>
        </div>
        <div className="search-foot"><span>Evidence from indexed pages</span><span>Passage-level citations</span></div>
      </form>

      {error && <p className="notice error" role="alert">{error}</p>}
      {!answer && !error && <section className="empty"><div className="empty-symbol">✳</div><div><h2>Your evidence will show up here</h2><p>Add a source through the REST API, then ask a question about it.</p></div></section>}

      {answer && <section className="results" aria-live="polite">
        <div className="result-heading"><div><p className="kicker">Evidence report</p><h2>{answer.question}</h2></div><span className="result-count">{answer.evidence.length} passages</span></div>
        <p className="summary">{answer.summary}</p>
        {answer.warnings.map((warning) => <p className="notice" key={warning}>⚠ {warning}</p>)}
        <div className="evidence-list">
          {answer.evidence.map((item) => <article className="evidence" key={item.citation_id}>
            <div className="evidence-meta"><span className="citation">{item.citation_id}</span><span className={`freshness ${item.freshness}`}>{item.freshness.replace('_', ' ')}</span><span className="score">fit {Math.round(item.score * 100)}%</span></div>
            <blockquote>{item.passage}</blockquote>
            <div className="source-row"><a href={item.url} target="_blank" rel="noreferrer">{item.title} <span aria-hidden="true">↗</span></a><span>{item.published_at ?? 'date unknown'}</span></div>
          </article>)}
        </div>
      </section>}
      <footer>Proofline <span>·</span> retrieval starter</footer>
    </main>
  )
}
