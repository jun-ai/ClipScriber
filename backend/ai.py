"""AI features: chapters, mindmap, Q&A via MiniMax-M3 (OpenAI-compatible).

MiniMax-M3 endpoint: https://api.minimax.chat/v1
Uses MINIMAX_API_KEY env var.
"""

import os
import json
from openai import OpenAI

BASE_URL = "https://api.minimax.chat/v1"

_client = None


def _get_api_key():
    return os.getenv("MINIMAX_API_KEY", "").strip()


def _get_client():
    global _client
    if _client is None:
        key = _get_api_key()
        if not key:
            raise RuntimeError("MINIMAX_API_KEY not configured")
        _client = OpenAI(api_key=key, base_url=BASE_URL)
    return _client


def _chat(prompt: str, system: str = "", max_tokens: int = 1024) -> str:
    """Single-turn chat with MiniMax-M3."""
    client = _get_client()
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    try:
        resp = client.chat.completions.create(
            model="MiniMax-M3",
            messages=messages,
            max_tokens=max_tokens,
            temperature=0.3,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response that may contain thinking tokens or markdown fences."""
    # Find the first JSON object in the text
    json_start = text.find("{")
    if json_start < 0:
        raise ValueError("No JSON object found in response")
    # Find matching closing brace
    depth = 0
    for i in range(json_start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                cleaned = text[json_start:i + 1]
                break
    else:
        cleaned = text[json_start:]
    # Strip markdown code fences
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3].strip()
    return json.loads(cleaned)


def generate_chapters(transcript: str) -> dict:
    """Split transcript into named chapters with start timestamps.

    Returns: {"chapters": [{"timestamp": "0:00", "title": "Intro", "summary": "..."}, ...]}
    """
    system = (
        "You are a video transcript chapter generator. Given a transcript with timestamps "
        "like '[0:15] text', split it into 3-7 logical chapters. Return ONLY valid JSON: "
        '{"chapters": [{"timestamp": "0:00", "title": "Chapter Title", "summary": "one-line summary"}]}. '
        "Use the timestamp from the first segment in each chapter. Titles should be clear and "
        "descriptive. If timestamps aren't present, estimate based on content transitions."
    )
    prompt = f"Transcript:\n{transcript[:8000]}"  # Truncate if too long
    try:
        result = _chat(prompt, system, max_tokens=800)
        return _extract_json(result)
    except (json.JSONDecodeError, Exception) as e:
        # Fallback: return a simple structure
        return {
            "chapters": [
                {"timestamp": "0:00", "title": "Full Transcript", "summary": "AI chapter generation unavailable"}
            ],
            "note": str(e),
        }


def generate_mindmap(transcript: str) -> dict:
    """Generate a mind map from transcript in Mermaid mindmap syntax.

    Returns: {"mermaid": "mindmap\\n  root((Title))\\n    ...", "title": "..."}
    """
    system = (
        "You are a transcript analyzer. Create a mind map of the key topics and ideas "
        "from the transcript. Return ONLY valid JSON: "
        '{"mermaid": "mindmap\\n  root((Main Topic))\\n    Subtopic\\n      Detail\\n    Another", '
        '"title": "Main Topic Title"}. '
        "Use Mermaid mindmap syntax. The root should capture the overall theme. "
        "Limit to 5-8 main branches with 1-3 sub-items each."
    )
    prompt = f"Transcript:\n{transcript[:6000]}"
    try:
        result = _chat(prompt, system, max_tokens=600)
        return _extract_json(result)
    except (json.JSONDecodeError, Exception) as e:
        return {
            "mermaid": "mindmap\n  root((Transcript))\n    AI analysis\n      unavailable",
            "title": "Transcript Mind Map",
            "note": str(e),
        }


def ask_question(transcript: str, question: str) -> dict:
    """Answer a question about the transcript.

    Returns: {"answer": "...", "confidence": "high|medium|low"}
    """
    system = (
        "You are a helpful assistant answering questions about a video transcript. "
        "Base your answer ONLY on the provided transcript. If the answer isn't in the "
        "transcript, say so clearly. Return ONLY valid JSON: "
        '{"answer": "Your answer here", "confidence": "high|medium|low"}. '
        "Confidence: 'high' if directly stated, 'medium' if reasonably inferred, "
        "'low' if speculative or partial match."
    )
    prompt = f"Transcript:\n{transcript[:8000]}\n\nQuestion: {question}"
    try:
        result = _chat(prompt, system, max_tokens=500)
        return _extract_json(result)
    except (json.JSONDecodeError, Exception) as e:
        return {
            "answer": "I couldn't analyze the transcript right now. Please try again.",
            "confidence": "low",
            "note": str(e),
        }


def is_configured() -> bool:
    """Check if the AI module is ready to use."""
    return bool(_get_api_key())
