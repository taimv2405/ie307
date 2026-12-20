"""Local-only OpenPronounce smoke benchmark; no external TTS."""
import json
import time
from pathlib import Path

import numpy as np
from openpronounce import assess, load_audio

ASSETS = Path(__file__).resolve().parents[2] / "apps/mobile/assets/audio/speaking"
CASES = {
    "say-that-again": "Could you say that again?",
    "get-to-the-station": "How do I get to the station?",
    "glass-of-water": "I'd like a glass of water, please.",
    "store-close": "What time does the store close?",
    "something-to-read": "I'm looking for something to read.",
}


def evaluate(name, audio, reference):
    started = time.perf_counter()
    try:
        result = assess(audio, reference, lang="en", acoustic=False)
        return {"case": name, "seconds": round(time.perf_counter() - started, 3),
                "result": result}
    except Exception as exc:
        return {"case": name, "seconds": round(time.perf_counter() - started, 3),
                "error": f"{type(exc).__name__}: {exc}"}


def main():
    results = []
    for name, reference in CASES.items():
        results.append(evaluate(name, load_audio(str(ASSETS / f"{name}.wav")), reference))
    audio = load_audio(str(ASSETS / "say-that-again.wav"))
    results.append(evaluate("warm-repeat", audio, CASES["say-that-again"]))
    results.append(evaluate("wrong-reference", audio, CASES["store-close"]))
    results.append(evaluate("silence", np.zeros(32000, dtype=np.float32), CASES["say-that-again"]))
    output = Path.home() / "ie307-openpronounce-results.json"
    output.write_text(
        json.dumps(results, indent=2, ensure_ascii=False, default=str) + "\n",
        encoding="utf-8",
    )
    for entry in results:
        result = entry.get("result", {})
        print(json.dumps({
            "case": entry["case"],
            "seconds": entry["seconds"],
            "scores": result.get("scores"),
            "reliable": result.get("reliable"),
            "reasons": result.get("reasons"),
            "transcribe": result.get("transcribe"),
            "error": entry.get("error"),
        }, ensure_ascii=False, default=str))
    print(f"Full results saved to: {output}")
    return int(any("error" in r for r in results[:6]))


if __name__ == "__main__":
    raise SystemExit(main())
