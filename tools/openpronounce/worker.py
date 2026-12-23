"""Model operations, imported only inside the inference process."""
import json
import time
import logging
import subprocess
import tempfile
from pathlib import Path


def assess_file(data: bytes, suffix: str, text: str):
    started = time.perf_counter()
    from openpronounce import audio, speech

    with tempfile.TemporaryDirectory(prefix="ie307-assess-") as directory:
        source = Path(directory) / ("input" + suffix)
        target = Path(directory) / "input.wav"
        if source == target:
            source = Path(directory) / "source.wav"
        source.write_bytes(data)
        conversion = time.perf_counter()
        subprocess.run(
            ["ffmpeg", "-nostdin", "-loglevel", "error", "-y",
             "-i", str(source), "-t", "30.1", "-ac", "1", "-ar", "16000",
             "-c:a", "pcm_s16le", str(target)],
            check=True, timeout=15, capture_output=True,
        )
        loading = time.perf_counter()
        sound = audio.load(str(target))
        if len(sound) > 30 * 16000:
            raise ValueError("Recording exceeds 30 seconds")
        inference = time.perf_counter()
        result = speech.compare_audio_with_text(sound, text, lang="en")
        encoding = time.perf_counter()
        # Match the upstream FastAPI JSON encoding.
        from fastapi.encoders import jsonable_encoder
        payload = json.loads(json.dumps(jsonable_encoder(result), allow_nan=False))
        logging.getLogger(__name__).warning("assessment timing setup=%.3fs ffmpeg=%.3fs load=%.3fs inference=%.3fs encode=%.3fs total=%.3fs", conversion-started, loading-conversion, inference-loading, encoding-inference, time.perf_counter()-encoding, time.perf_counter()-started)
        return payload


def warmup():
    path = Path(__file__).resolve().parents[2] / (
        "apps/mobile/assets/audio/speaking/say-that-again.wav"
    )
    result = assess_file(path.read_bytes(), ".wav", "Could you say that again?")
    if not result.get("reliable"):
        raise RuntimeError("Warm-up assessment was unreliable")
