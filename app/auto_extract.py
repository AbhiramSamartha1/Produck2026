import asyncio

from fastapi import HTTPException
from fastapi.concurrency import run_in_threadpool


async def extract_research_evidence(
    body,
    research,
    inspect_function,
    answer_function,
    answer_model
):
    research["auto_extracted"] = False
    research["extracted_sources"] = []
    research["extraction_errors"] = []
    research["sources_saved"] = 0
    research["extraction_attempts"] = 0

    if not body.allow_web or not body.auto_extract:
        return research

    if research["mode"] != "web":
        return research

    if not research["web_results"]:
        return research

    seen_urls = set()
    saved_ids = set()

    for result in research["web_results"]:

        if research["extraction_attempts"] >= 3:
            break

        if result.url in seen_urls:
            continue

        seen_urls.add(result.url)
        research["extraction_attempts"] += 1

        try:
            inspection = await inspect_function(
                result.inspect
            )

            saved_ids.add(inspection.source_id)

            research["extracted_sources"].append({
                "source_id": inspection.source_id,
                "title": result.title,
                "url": result.url,
                "status": inspection.status,
                "passage_count": len(inspection.evidence),
                "extract_chars": inspection.extract_chars,
                "elapsed_ms": inspection.elapsed_ms,
                "warnings": inspection.warnings
            })

        except HTTPException as error:

            research["extraction_errors"].append({
                "url": result.url,
                "error": str(error.detail)
            })

            if error.status_code in (429, 503):
                break

        except asyncio.TimeoutError:

            research["extraction_errors"].append({
                "url": result.url,
                "error": "Source extraction timed out."
            })

    research["sources_saved"] = len(saved_ids)
    research["auto_extracted"] = bool(saved_ids)

    if saved_ids:

        updated_request = answer_model(
            question=body.question,
            freshness=body.freshness,
            limit=body.limit
        )

        updated_report = await run_in_threadpool(
            answer_function,
            updated_request
        )

        research["local_report"] = updated_report

        if (
            updated_report.check.decision == "review"
            and updated_report.evidence
        ):
            research["mode"] = "extracted"
        else:
            research["mode"] = "partial"

    else:
        research["warnings"].append(
            "No sources could be extracted automatically."
        )

    return research
