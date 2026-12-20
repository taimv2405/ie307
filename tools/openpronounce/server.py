"""IE307 local pronunciation HTTP API."""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from supervisor import Deadline, Supervisor, Unavailable

supervisor = Supervisor()
MAX_BYTES = 10 * 1024 * 1024


@asynccontextmanager
async def lifespan(app):
    supervisor.start()
    try:
        yield
    finally:
        await supervisor.close()


app = FastAPI(title="IE307 pronunciation", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/ready")
async def ready():
    ok = supervisor.ready and supervisor.process is not None and supervisor.process.is_alive()
    return JSONResponse(
        {"ready": ok, "busy": supervisor.busy},
        status_code=200 if ok else 503,
    )


@app.post("/pronunciation")
async def pronunciation(
    file: UploadFile = File(...),
    expected_text: str = Form(...),
    lang: str = Form("en"),
):
    text = expected_text.strip()
    suffix = Path(file.filename or "").suffix.lower()
    try:
        if lang != "en" or not text or len(text) > 500:
            raise HTTPException(422, "Invalid language or reference text")
        if suffix not in (".wav", ".m4a"):
            raise HTTPException(415, "Only WAV and M4A supported")
        data = await file.read(MAX_BYTES + 1)
        if not data or len(data) > MAX_BYTES:
            raise HTTPException(413, "Invalid audio size")
    finally:
        await file.close()
    try:
        return await supervisor.assess(data, suffix, text)
    except Unavailable:
        raise HTTPException(503, "Inference busy or unavailable", headers={"Retry-After": "3"})
    except Deadline:
        raise HTTPException(504, "Inference deadline exceeded")
    except ValueError:
        raise HTTPException(422, "Audio assessment failed")
    except (EOFError, OSError):
        raise HTTPException(503, "Inference worker disconnected")
