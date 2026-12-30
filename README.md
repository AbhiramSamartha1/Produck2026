# Proofline • Produck search and evidence

Proofline discovers pages via Produck MCP, saves selected text to PostgreSQL and returns matching quotations with their source and position.

## Search the web with Produck

Open this folder in VS Code. You need Docker Desktop, Python 3.12 and a linked Produck plugin on the Mac. Run the following command in the integrated terminal.

```sh
bash scripts/produck.sh
```

Leave the terminal open. The launcher prepares an isolated Python environment for the connector. It starts the installed Produck MCP command, discovers Tavily Search and Extract and starts the Compose services. The connector establishes an authenticated WebSocket to the API on 127.0.0.1. Docker receives a temporary connector secret. Your Produck credentials stay with the installed plugin.

When you see **Produck connected**, open a second terminal in this folder.

```sh
python3 scripts/search.py "How does FastAPI validate request bodies?" --role engineering
```

Choose a page number to extract and save. Choose a passage number to reopen its citation from PostgreSQL. Press Return at either prompt to exit. The terminal display tidies whitespace. The JSON response preserves the exact quote.

### Agent API

Use [Swagger](http://127.0.0.1:8000/docs) or an HTTP client. If you enable `EVIDENCE_API_KEY`, export it to the CLI shell or set the HTTP header `X-API-Key`.

| Request | Input and behavior |
| --- | --- |
| `GET /v1/produck/status` | Shows whether the local connector completed discovery and connected to FastAPI. |
| `POST /v1/find` | Send `{"query":"How does FastAPI validate request bodies?","role":"engineering","freshness":"any","limit":5}`. Returns URL candidates and a reason for each rank. |
| `POST /v1/inspect` | Paste a result's `inspect` object. This sends the URL and query to Tavily through Produck and stores up to three selected text chunks as one source. It returns matching passages, offsets, character counts, elapsed time and warnings. |
| `POST /v1/open` | Send the inspection's `url` and a `slice_id` equal to the passage's `citation_id`. Reads the saved snapshot, checks the URL and compares the exact stored substring. |

Results can be inspected for 15 minutes while the connector keeps them in its recent URL list (128 entries). A new connector starts with an empty list. Saved quotes remain available through `open` until you delete the source via `DELETE /v1/sources/{source_id}`.

### What the results mean

- Roles are general, engineering, security and sales. Keywords can move a result up to two positions in the Tavily ranking.
- The managed search tool has no strict date filter. The day, week, month and year options add a date hint. Known out-of-window dates are excluded and undated candidates appear after dated ones. Extracts retain an unknown publication date. Saving a page does not establish its publication date.
- Search snippets and page text are untrusted. Pattern checks can miss instructions or exclude legitimate discussion. The connector exposes only search and extraction. Text is never executed.
- The extract may omit parts of the original page. Offsets and character counts refer to that saved extract. Counts exclude JSON overhead. A matching quotation establishes what the saved text says. Check whether it supports the requested claim.
- A missing or restricted page yields an error. If no eligible passage matches a query, the response includes `no_match`. An exact match in storage says nothing about subsequent changes on the live page.

### Local operation

Use Ctrl+C to stop the connector. Saved-source search still runs in Docker. Restart with `bash scripts/produck.sh` after recreating Compose containers. If a connection fails, check that Docker Desktop is running, Produck is linked, and port 8000 is available. Run `docker compose logs --tail=20 api` for API startup errors.

This connector targets the local single-worker Docker setup. A hosted deployment needs a separately configured remote integration. Do not publish the local connector or copy your Produck configuration into the Docker image.

## Start only the saved-source API and database

Open the folder containing `docker-compose.yml`. With Docker Desktop running, use the integrated terminal.

```sh
docker compose up -d --build
```

PostgreSQL 16 starts first. The migration job applies any pending files and exits. FastAPI then starts at [localhost:8000/docs](http://localhost:8000/docs). The API reloads when you edit Python files under `app/`. Compose uses a local database even when you have a Neon URL in your shell.

If you already have a starter database under a different Compose project name, use `docker compose -p YOUR_OLD_PROJECT up -d --build` to reuse its volume. The default project name is `proofline-starter`. Stop older API processes on port 8000 before starting a second copy.

| Task | Terminal command |
| --- | --- |
| See the migration output | `docker compose logs migrate` |
| Open a PostgreSQL prompt | `docker compose exec postgres psql -U postgres -d proofline` |
| Follow API logs | `docker compose logs -f api` |
| Stop the stack and retain saved sources | `docker compose down` |

## Review the component

1. [001_sources.sql](migrations/001_sources.sql) creates or adopts the starter table. It converts legacy ISO date strings and preserves source IDs.
2. [002_passages.sql](migrations/002_passages.sql) links each quote to its source and indexes words with PostgreSQL full-text search. Deleting the source also deletes its passages.
3. [migrate.py](app/migrate.py) tracks the SQL checksums in `proofline_migrations` and indexes previous sources. Pending changes commit together. If one fails, the transaction rolls back. Add a new numbered file for future schema changes.
4. [passages.py](app/passages.py) records the original text and offsets of each eligible passage. [main.py](app/main.py) searches the index, then ranks a bounded set of candidates by term coverage and density.

## Add a page

In the [API docs](http://localhost:8000/docs), open `POST /v1/sources`, choose **Try it out**, enter the following fictional example and click **Execute**.

```json
{
  "url": "https://example.com/orbit/exports",
  "title": "Orbit export guide",
  "content": "Orbit exports are available as CSV or JSON. Download links expire after 24 hours.",
  "published_at": "2026-12-01"
}
```

Open `POST /v1/answer` and submit the question below.

```json
{
  "question": "When do download links expire?",
  "limit": 3
}
```

The matching quote is **Download links expire after 24 hours.** The API returns the source, date, fit score and citation ID. The offsets use Unicode characters, starting at zero with an exclusive end. In Python, `content[start_char:end_char]` gives the quote. Each passage has at most 800 characters. Identical quotes at different positions have distinct IDs. Earlier starter citation IDs change on migration.

Omit `source_ids` or pass an empty list to search all saved sources. Use `GET /v1/sources` to find IDs. `DELETE /v1/sources/{source_id}` removes the selected page and its quotes.

For manually submitted sources, the URL is supplied by the caller. Proofline does not fetch it on import. A small set of patterns excludes some instruction-like passages. Keep treating all retrieved text as untrusted. Relevance scores measure keyword fit, and freshness uses the supplied publication date.

## Optional React UI

With Node.js 20 or newer, open a second terminal.

```sh
cd frontend
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173) and search your saved pages. The UI expects the API on localhost port 8000. Use `VITE_API_URL` for a different backend. The starter UI expects an empty `EVIDENCE_API_KEY`. If you enable this key, use an API client with the `X-API-Key` header. Keep secrets out of the frontend.

## Run Python directly or use Neon

For a Python 3.12 environment on macOS or Linux, start only the database service if you need local PostgreSQL. Use a separate terminal from any running API.

```sh
docker compose up -d --wait postgres
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m app.migrate
python -m uvicorn app.main:app --reload
```

The Python commands load a project-root `.env` if present. Existing shell settings take precedence. Local PostgreSQL works with the defaults. For Neon, skip the Docker command and set the following values for the same branch and database before migrating.

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Pooled Neon URL for FastAPI |
| `DATABASE_URL_UNPOOLED` | Direct Neon URL for the migration command |
| `CORS_ORIGINS` | Comma-separated frontend origins for FastAPI |

For a hosted release, apply the migrations separately before deploying the API. The FastAPI entry point is `app/main.py` in the repository root. Use `frontend/` for a separate Vercel frontend project.
