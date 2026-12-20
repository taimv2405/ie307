"""Inspect raw assessment diagnostics via the running local service."""
import argparse
import json
import mimetypes
import time
from pathlib import Path
from urllib.request import Request, urlopen
from uuid import uuid4

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("reference")
    args = parser.parse_args()
    boundary = uuid4().hex
    chunks = []
    for name, value in (("expected_text", args.reference), ("lang", "en")):
        chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    suffix = args.audio.suffix.lower()
    if suffix not in (".wav", ".m4a"):
        parser.error("Expected WAV or M4A")
    mime = mimetypes.guess_type(args.audio.name)[0] or "application/octet-stream"
    chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="sample{suffix}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + args.audio.read_bytes() + b"\r\n")
    chunks.append(f"--{boundary}--\r\n".encode())
    request = Request("http://127.0.0.1:8001/pronunciation", data=b"".join(chunks),
                      headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    started = time.perf_counter()
    with urlopen(request, timeout=60) as response:
        result = json.load(response)
    diff = result.get("differences", {})
    print(json.dumps({
        "reference": args.reference,
        "seconds": round(time.perf_counter()-started, 3),
        "transcript": result.get("transcribe"),
        "reliable": result.get("reliable"),
        "reasons": result.get("reasons"),
        "audio_quality": result.get("audio_quality"),
        "alignment": diff.get("alignment"),
        "word_error_rate": diff.get("word_error_rate"),
        "phoneme_error_rate": diff.get("phoneme_error_rate"),
        "scores_diagnostic_only": result.get("scores"),
        "words": [{k: w.get(k) for k in ("word", "position", "confidence", "missing", "missing_confidence", "mispronounced", "guessed")} for w in diff.get("words", [])],
        "extra": diff.get("extra"),
    }, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    main()
