"""Short, explicitly submitted audio clips. No local recording storage."""
import json
import os
import secrets
from urllib.error import HTTPError
from urllib.request import Request as UpstreamRequest, urlopen

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

router = APIRouter(prefix="/v1/voice", tags=["Voice input"])


def transcribe(audio, mime, extension, key):
    boundary = secrets.token_hex(24)
    prefix = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v2\r\n'
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="question.{extension}"\r\n'
        f'Content-Type: {mime}\r\n\r\n'
    ).encode()
    body = prefix + audio + f"\r\n--{boundary}--\r\n".encode()
    request = UpstreamRequest(
        "https://api.elevenlabs.io/v1/speech-to-text",
        data=body,
        headers={"xi-api-key": key, "Content-Type": f"multipart/form-data; boundary={boundary}"},
    )
    try:
        with urlopen(request, timeout=45) as response:
            data = json.load(response)
    except HTTPError as exc:
        raise HTTPException(502, f"ElevenLabs returned {exc.code}. Check audio, key and quota.") from exc
    except (OSError, ValueError) as exc:
        raise HTTPException(502, "Speech service unavailable. Try typing.") from exc
    text = data.get("text") if isinstance(data, dict) else None
    if not isinstance(text, str) or not text.strip():
        raise HTTPException(422, "No speech detected. Please try again.")
    return {"text": text.strip()}


@router.get("/status")
def status():
    return {"configured": bool(os.getenv("ELEVENLABS_API_KEY", "").strip())}


@router.post("/transcribe")
async def voice_input(request: Request):
    key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "ElevenLabs key missing from the API container.")
    mime = request.headers.get("content-type", "").split(";")[0].strip().lower()
    ext = {"audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg"}.get(mime)
    if not ext:
        raise HTTPException(415, "Use WebM, MP4 or Ogg audio.")
    audio = await request.body()
    if not audio or len(audio) > 2 * 1024 * 1024:
        raise HTTPException(422, "Record a short question under 2 MiB.")
    return await run_in_threadpool(transcribe, audio, mime, ext, key)
