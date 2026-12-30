"""Interactive client for the three Proofline tools. Uses the Python standard library."""

import argparse
import json
import os
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def display(value):
    # Web text can contain terminal formatting or invisible direction controls.
    return " ".join("".join(ch for ch in str(value)
                            if not unicodedata.category(ch).startswith("C") or ch.isspace()).split())


def post(tool, body):
    headers = {"Content-Type": "application/json"}
    if os.getenv("EVIDENCE_API_KEY"):
        headers["X-API-Key"] = os.environ["EVIDENCE_API_KEY"]
    request = Request("http://127.0.0.1:8000/v1/" + tool, data=json.dumps(body).encode(),
                      headers=headers)
    try:
        with urlopen(request, timeout=55) as response:
            return json.load(response)
    except HTTPError as error:
        try:
            detail = json.load(error)["detail"]
        except (ValueError, KeyError):
            detail = "See docker compose logs api."
        raise SystemExit(f"{tool} returned HTTP {error.code}. {display(detail)}") from None
    except (URLError, TimeoutError):
        raise SystemExit("Start bash scripts/produck.sh and wait for the connected message.") from None


def choose(values, prompt):
    while True:
        entry = input(prompt).strip()
        if not entry:
            raise SystemExit(0)
        if entry.isdecimal() and 1 <= int(entry) <= len(values):
            return values[int(entry) - 1]
        print(f"Enter a number from 1 to {len(values)}, or press Return to exit.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("--role", choices=["general", "engineering", "security", "sales"], default="general")
    parser.add_argument("--freshness", choices=["any", "day", "week", "month", "year"], default="any")
    parser.add_argument("--explain", action="store_true", help="Show the points behind each rank.")
    args = vars(parser.parse_args())
    explain = args.pop("explain")
    pages = post("find", args)
    print("\nProduck MCP / Tavily  ·  Unverified search results")
    if pages.get("documentation_lookup"):
        print("Checked for additional project documentation through Produck.")
    if explain:
        print("Ranking points measure how well the result fits this search.")
    for warning in pages["warnings"]:
        print(display(warning))
    if not pages["results"]:
        raise SystemExit("No usable results. Try a broader query.")
    for index, page in enumerate(pages["results"], 1):
        points = f"  [{page['score']}/100]" if "score" in page else ""
        published = f"  ({page['date_hint']})" if page['date_hint'] else ""
        print(f"\n{index}. {display(page['title'])}{points}{published}")
        print("  ", display(page["url"]))
        print("  ", display(page["fit_reason"]))
        if explain and "score_parts" in page:
            parts = page["score_parts"]
            values = [f"{name.replace('_', ' ')} {value:+d}" for name, value in parts.items()]
            print(f"   {page['search_scope']} result #{page['provider_position']} | " + " | ".join(values))
            if page["matched_terms"]:
                print("   Query matches:", display(", ".join(page["matched_terms"])))
    chosen = choose(pages["results"], "\nPage to extract and save [Return to exit] ")
    report = post("inspect", chosen["inspect"])
    print(f"\n{report['returned_chars']:,} quote characters from "
          f"{report['extract_chars']:,} extracted characters in {report['elapsed_ms']} ms")
    print(f"Passages excluded by instruction filters: {report['excluded_passages']}")
    dates = report.get("date_filter", {})
    if dates.get("cutoff"):
        print(f"Publication window • {dates['cutoff']} through {dates['as_of']}")
    check = report.get("check")
    if check:
        print("Evidence check •", display(check["decision"]))
        if explain and not dates.get("blocked_by"):
            hits = check["matched_terms"]
            print(f"Closest passage matched {len(hits)}/{len(hits) + len(check['missing_terms'])} terms")
    for warning in report["warnings"]:
        print(display(warning))
    if not report["evidence"]:
        print(display(report["summary"]))
        return
    for index, quote in enumerate(report["evidence"], 1):
        role = "Context only" if quote.get("match_role") == "context" else "Review"
        print(f"\n{index}. [{role}] {display(quote['passage'])}")
    selected = choose(report["evidence"], "\nQuote to check against saved text [Return to exit] ")
    source = post("open", {"url": report["url"], "slice_id": selected["citation_id"]})
    print(f"\nExact match in saved extract [{source['start_char']}:{source['end_char']}]")
    print(display(source["citation_id"]), display(source["url"]))
    print(display(source["passage"]))


if __name__ == "__main__":
    main()
