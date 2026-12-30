"""Build the searchable excerpt index for imports and existing starter pages."""

import hashlib
import re

MAX_CHARS = 800
BOUNDARY = re.compile(r"\[\.\.\.\]|(?<=[.!?])\s+(?=[A-Z])|[\r\n]+")
INSTRUCTION = re.compile(
    r"\b(?:ignore|disregard|forget)\s+(?:(?:all|any)\s+)?(?:previous|prior|above)\s+(?:instructions|rules)\b"
    r"|\b(?:system\s+prompt|developer\s+message|hidden\s+instruction)\b"
    r"|\b(?:reveal|print|exfiltrate)\s+(?:(?:the|your)\s+)?(?:secret|password|api\s+key|system\s+prompt)\b"
    r"|\b(?:you\s+are\s+now|act\s+as|pretend\s+to\s+be)\s+(?:an?\s+)?(?:different|unrestricted|admin)\b",
    re.IGNORECASE,
)
LIST_MARK = re.compile(r"(?:[-+*•]|\d+[.)])[ \t]+")
LINE_BREAK = re.compile(r"\r\n?|\n")


def spans(text: str):
    """Attach list items to their lead-in using only contiguous source ranges."""
    current = None
    in_list = False
    for start, end in fragments(text):
        if current is not None:
            left, right = current
            gap = text[right:start]
            # Leave a blank line, a missing chunk or a long list as a hard break.
            if (end - left <= MAX_CHARS and gap.isspace()
                    and len(LINE_BREAK.findall(gap)) == 1):
                marked = LIST_MARK.match(text, start, end) is not None
                indented = gap.endswith((" ", "\t"))
                lead = text[right - 1] == ":"
                detail = text.startswith("+ ", start)
                if lead or detail or (in_list and (marked or indented)):
                    current = left, end
                    in_list = in_list or lead
                    continue
            yield current
        current = start, end
        in_list = False
    if current is not None:
        yield current


def fragments(text: str):
    """Keep short facts and cap long sentences without rewriting the quote."""
    start = 0
    for match in BOUNDARY.finditer(text):
        yield from bounded(text, start, match.start())
        start = match.end()
    yield from bounded(text, start, len(text))


def bounded(text: str, start: int, end: int):
    while end > start and text[end - 1].isspace():
        end -= 1
    while start < end:
        if text[start].isspace():
            start += 1
            continue
        stop = min(start + MAX_CHARS, end)
        if stop < end:
            space = text.rfind(" ", start, stop)
            if space > start:
                stop = space
        yield start, stop
        start = stop


def index_source(db, source_id: str, content: str) -> None:
    # Match before splitting, so a line break cannot hide a known pattern.
    matches = INSTRUCTION.finditer(content)
    match = next(matches, None)
    excluded = 0
    seen = set()
    with db.cursor() as cursor, cursor.copy(
        "COPY passages (citation_id, source_id, start_char, end_char, passage) FROM STDIN"
    ) as copy:
        for start, end in spans(content):
            while match and match.end() <= start:
                match = next(matches, None)
            if match and match.start() < end:
                excluded += 1
                continue
            passage = content[start:end]
            # Keep the first eligible occurrence. Never normalize the saved quote.
            normalized = " ".join(passage.split())
            if normalized in seen:
                continue
            seen.add(normalized)
            key = f"{source_id}:{start}:{end}".encode()
            citation = "ev-" + hashlib.sha256(key).hexdigest()[:16]
            copy.write_row((citation, source_id, start, end, passage))
    if excluded:
        db.execute("UPDATE sources SET excluded_passages = %s WHERE id = %s", (excluded, source_id))
