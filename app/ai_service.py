import json
import os
from urllib.request import Request, urlopen


OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://ollama:11434"
)

MODEL_NAME = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5:1.5b"
)


def generate_answer(question: str) -> str:

    payload = {
        "model": MODEL_NAME,
        "system": (
            "You are Proofline, a research assistant. "
            "Always respond in clear and simple English, regardless of the language of the question or sources. Keep any direct source quotation verbatim in its original language. "
            "Explain concepts using short examples. "
            "Do not invent citations. "
            "Clearly acknowledge uncertainty."
        ),
        "prompt": question,
        "stream": False,
        "options": {
            "temperature": 0.2,
            "num_predict": 350,
            "num_ctx": 2048
        },
        "keep_alive": "2m"
    }

    request = Request(
        f"{OLLAMA_URL}/api/generate",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    with urlopen(request, timeout=180) as response:
        data = json.load(response)

    answer = data.get("response")

    if not isinstance(answer, str) or not answer.strip():
        raise ValueError("AI returned an empty response.")

    return answer.strip()
