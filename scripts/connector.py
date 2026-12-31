"""Run the locally installed Produck MCP server for two fixed read-only tools."""

import asyncio
from datetime import datetime, timedelta, timezone
import ipaddress
import json
import os
import re
from pathlib import Path
import secrets
import socket
import subprocess
import time
from urllib.parse import urlsplit

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed, InvalidMessage, InvalidStatus

BIN = Path.home() / ".produck/bin" / ("produck.cmd" if os.name == "nt" else "produck")
SOCKET = "ws://127.0.0.1:8000/_local/produck"
SEARCH, EXTRACT = "TAVILY_SEARCH", "TAVILY_EXTRACT"


class Unavailable(Exception):
    pass


async def call(session, name, arguments, timeout=32):
    # A Produck result starts with a human status line, followed by JSON.
    async with asyncio.timeout(timeout):
        reply = await session.call_tool(name, arguments=arguments)
    if reply.isError:
        raise Unavailable("Produck could not complete the call. Check the plugin and usage limits.")
    for block in reversed(reply.content):
        if block.type != "text":
            continue
        try:
            payload = json.loads(block.text)
        except ValueError:
            continue
        if isinstance(payload, dict):
            return payload
    if isinstance(reply.structuredContent, dict):
        return reply.structuredContent
    raise Unavailable("Produck returned no usable JSON. Try a narrower query or a smaller page.")


async def discover(session):
    await session.initialize()
    names = {tool.name for tool in (await session.list_tools()).tools}
    if not {"produck_find_app_tools", "produck_run_app_tool"} <= names:
        raise Unavailable("Update the Produck plugin on this computer to enable app tools.")
    available = set()
    # A natural-language lookup can return another provider even with an app filter.
    # Ask for the two exact tool names before falling back to descriptive queries.
    for query in (SEARCH, EXTRACT, "Tavily web search", "Tavily extract URL text"):
        data = await call(session, "produck_find_app_tools", {"query": query, "apps": ["tavily"]})
        for item in data.get("tools", []):
            name = item.get("tool")
            if name not in (SEARCH, EXTRACT):
                continue
            if item.get("access") == "connect_first":
                raise Unavailable(f"Produck requests a Tavily connection for {name}.")
            if item.get("access") in ("instant", "connected"):
                available.add(name)
        if {SEARCH, EXTRACT} <= available:
            return
    missing = ", ".join(sorted({SEARCH, EXTRACT} - available))
    raise Unavailable(f"Produck discovery did not return {missing}. Restart the connector.")


async def public_host(url):
    # Only selected search results go to the remote extractor. Never fetch a URL locally.
    try:
        parts = urlsplit(url)
        host = parts.hostname
        if (parts.scheme not in ("http", "https") or not host or "." not in host
                or parts.username is not None or parts.password is not None
                or parts.port not in (None, 80, 443) or "\\" in url
                or host.rstrip(".").endswith((".local", ".localhost", ".internal"))):
            return False
        async with asyncio.timeout(4):
            records = await asyncio.get_running_loop().getaddrinfo(host, None, type=socket.SOCK_STREAM)
        return bool(records) and all(ipaddress.ip_address(row[4][0]).is_global for row in records)
    except (ValueError, OSError, TimeoutError):
        return False


def serper_date(value, now):
    """Normalize dates from structured search metadata only."""
    if not isinstance(value, str) or len(value) > 80:
        return None
    value = value.strip()
    if value.lower() in ("just now", "today", "yesterday"):
        return (now.date() - timedelta(days=int(value.lower() == "yesterday"))).isoformat()
    match = re.fullmatch(r"(\d{1,4}|a|an) (second|minute|hour|day|week)s? ago", value, re.I)
    if match:
        count, unit = match.groups()
        delta = timedelta(**{unit.lower()+"s": int(count) if count.isdigit() else 1})
        return (now - delta).date().isoformat()
    for fmt in ("%Y-%m-%d", "%b %d, %Y", "%B %d, %Y", "%d %b %Y", "%d %B %Y"):
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            pass
    return None


async def handle(session, job, candidates):
    query = job.get("query")
    if not isinstance(query, str) or not (1 <= len(query.strip()) <= 400):
        return {"status": 422, "error": "Enter a query of 1–400 characters."}
    if job["op"] == "find":
        tool = SEARCH
        args = {"query": query, "max_results": min(10, max(1, int(job["count"]))),
                "search_depth": "basic", "include_answer": False,
                "include_raw_content": False, "include_images": False}
        domains = job.get("domains")
        if domains is not None:
            if (not isinstance(domains, list) or not 1 <= len(domains) <= 4
                    or not all(isinstance(d, str) and len(d) <= 253 and
                               re.fullmatch(r"(?:[a-z0-9-]+\.)+[a-z]{2,63}", d)
                               for d in domains)):
                return {"status": 422, "error": "Invalid documentation host list."}
            args["include_domains"] = domains
        window = job.get("time_filter", "any")
        if window != "any":
            if window not in ("day", "week", "month", "year"):
                return {"status": 422, "error": "Invalid publication window."}
            tool = "SERPER_SEARCH_WEB"
            if domains:
                query += " (" + " OR ".join("site:" + d for d in domains) + ")"
            args = {"query": query, "time_filter": window, "result_count": 10}
    elif job["op"] == "inspect":
        url = job["url"]
        expires, reported_date = candidates.get(url, (0, None))
        if expires < time.monotonic():
            return {"status": 409, "error": "Run find again and use a URL from the latest results."}
        if not await public_host(url):
            return {"status": 422, "error": "Select a public web URL with a resolvable host."}
        tool = EXTRACT
        args = {"urls": [url], "query": query, "chunks_per_source": 3,
                "format": "text", "extract_depth": "basic", "timeout": 18}
    else:
        return {"status": 400, "error": "Unsupported operation."}

    payload = await call(session, "produck_run_app_tool", {"tool": tool, "arguments": args},
                         timeout=8 if job.get("domains") else 32)
    if tool == "SERPER_SEARCH_WEB":
        rows = payload.get("organic_results")
        if isinstance(rows, list):
            now = datetime.now(timezone.utc)
            rows = [{"url": row.get("link"), "title": row.get("title"),
                     "content": row.get("snippet"),
                     "published_date": serper_date(row.get("date"), now)}
                    for row in rows if isinstance(row, dict)]
        tool = SEARCH
    else:
        rows = payload.get("results")
    if not isinstance(rows, list):
        raise Unavailable("No results payload from Produck. Check service access and quota.")
    if tool == SEARCH:
        results = []
        for row in rows[:10]:
            link = row.get("url")
            if not isinstance(link, str) or not 0 < len(link) <= 2048:
                continue
            title = str(row.get("title") or "")[:300]
            candidates.pop(link, None)
            # Pin provider metadata to this recent URL for the inspect call.
            published = row.get("published_date")
            if not isinstance(published, str) or len(published) > 100:
                published = None
            candidates[link] = (time.monotonic() + 900, published)
            while len(candidates) > 128:
                del candidates[next(iter(candidates))]
            results.append({"url": link, "title": title,
                            "snippet": str(row.get("content") or "")[:500],
                            "date": published})
        return {"data": results}
    if not rows or not isinstance(rows[0].get("raw_content"), str) or not rows[0]["raw_content"].strip():
        return {"status": 424, "error": "No readable text. The page may require sign-in or rendering."}
    if rows[0].get("url", url).rstrip("/") != url.rstrip("/"):
        return {"status": 409, "error": "The extractor reported a different source URL. Search again."}
    return {"data": {"text": rows[0]["raw_content"], "published_date": reported_date}}


async def serve(session, token):
    candidates = {}
    attempts = 0
    while attempts < 30:
        try:
            async with connect(SOCKET, proxy=None, open_timeout=4, max_size=16384,
                               additional_headers={"X-Proofline-Connector": token}) as ws:
                attempts = 0
                print("Produck connected. Open http://127.0.0.1:8000/docs", flush=True)
                async for message in ws:
                    job = json.loads(message)
                    try:
                        reply = await handle(session, job, candidates)
                    except Unavailable as error:
                        reply = {"error": str(error)}
                    except TimeoutError:
                        reply = {"status": 504, "error": "The Produck tool timed out."}
                    except Exception as error:
                        print("MCP call failed", type(error).__name__, flush=True)
                        reply = {"error": "Produck call failed. Restart the connector if this continues."}
                    await ws.send(json.dumps({"id": job["id"], **reply}))
        except (ConnectionClosed, InvalidMessage, InvalidStatus, OSError, TimeoutError) as error:
            # Docker can forward the TCP port before Uvicorn can answer a handshake.
            if attempts in (0, 9, 19):
                print(f"Waiting for the local API ({type(error).__name__}). Retrying...", flush=True)
        attempts += 1
        await asyncio.sleep(1)
    raise Unavailable("Proofline is unavailable. Check docker compose logs api.")


async def main():
    token = secrets.token_urlsafe(32)
    print("Checking access to Tavily through Produck MCP...", flush=True)
    async with stdio_client(StdioServerParameters(command=str(BIN), args=["mcp"])) as streams:
        async with ClientSession(*streams) as session:
            async with asyncio.timeout(65):
                await discover(session)
            print("Produck found search and extraction. Starting Docker...", flush=True)
            await asyncio.to_thread(
                subprocess.run, ["docker", "compose", "up", "-d", "--build", "api"],
                env={**os.environ, "PROOFLINE_CONNECTOR_TOKEN": token}, check=True,
            )
            await serve(session, token)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Connector stopped. Docker services can keep running.")
    except Exception as error:
        while isinstance(error, BaseExceptionGroup):
            error = error.exceptions[0]
        if isinstance(error, Unavailable):
            raise SystemExit(str(error)) from None
        raise SystemExit(f"Startup failed ({type(error).__name__}). Check Docker Desktop and Produck.") from None
