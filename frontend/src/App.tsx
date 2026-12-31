import AppIcon from "./components/AppIcon";
import { API_URL } from "./api";
import EditorialHero from "./components/EditorialHero";
import { Link } from "react-router-dom";
import { useNovaGuide } from "./components/Nova";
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

export default function App() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useNovaGuide(busy ? 10 : error ? 12 : answer ? (answer.evidence.length ? 7 : 9) : 3)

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
      

      <EditorialHero kind="evidence" eyebrow="Citation-backed research" title={<>Find the answer.<br /><span className="pl-highlight">Keep the evidence.</span></>} description="Ask across your indexed sources. See the exact passage, its origin, its freshness and relevance." />

      <form className="search-box" onSubmit={search}>
        <label htmlFor="question">What do you need to know?</label>
        <div className="search-row">
          <input id="question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about your sources…" />
          <button type="submit" disabled={busy || !question.trim()}><AppIcon name={busy ? "loading" : "search"} className={busy ? "pl-spin" : ""} /> {busy ? 'Searching…' : 'Find evidence'} <AppIcon name="external" size={16} /></button>
        </div>
        <div className="search-foot"><span><AppIcon name="database" size={16} /> Evidence from indexed pages</span><span><AppIcon name="shield" size={16} /> Passage-level citations</span></div>
      </form>

      {error && <p className="notice error" role="alert">{error}</p>}
      {!answer && !error && <section className="empty"><div className="empty-symbol"><AppIcon name="book" size={24} /></div><div><h2>Your evidence will show up here</h2><p>Find and inspect a web source first, then ask a question about your library.</p><Link className="pl-empty-link" to="/search">Discover sources <AppIcon name="next" size={16} /></Link></div></section>}

      {answer && <section className="results" aria-live="polite">
        <div className="result-heading"><div><p className="kicker">Evidence report</p><h2>{answer.question}</h2></div><span className="result-count">{answer.evidence.length} {answer.evidence.length === 1 ? "passage" : "passages"}</span></div>
        <p className="summary">{answer.summary}</p>
        {answer.warnings.map((warning) => <p className="notice" key={warning}><AppIcon name="alert" size={16} /> {warning}</p>)}
        <div className="evidence-list">
          {answer.evidence.map((item) => <article className="evidence" key={item.citation_id}>
            <div className="evidence-meta"><span className="citation">{item.citation_id}</span><span className={`freshness ${item.freshness}`}>{item.freshness.replace('_', ' ')}</span><span className="score">fit {Math.round(item.score * 100)}%</span></div>
            <blockquote>{item.passage}</blockquote>
            <div className="source-row"><a href={item.url} target="_blank" rel="noreferrer">{item.title} <AppIcon name="external" size={15} /></a><span>{item.published_at ?? 'date unknown'}</span></div>
          </article>)}
        </div>
      </section>}

    </main>
  )
}
