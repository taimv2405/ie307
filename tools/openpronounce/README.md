# IE307 OpenPronounce service

Local Linux/WSL CPU inference service. The HTTP process supervises one model worker; concurrent assessments receive HTTP 503 instead of queueing. The service binds to loopback only.

## Setup and operation

Use the existing provisioned Python 3.12 virtual environment with FFmpeg, CPU PyTorch and the dependencies in requirements.txt. The requirements are top-level pins, not a complete lockfile. Provision model and Piper caches online before offline startup. A fresh-machine provisioning procedure and model/license review remain necessary before distribution.

From the repository root:

```bash
source ~/ie307-openpronounce/bin/activate
bash tools/openpronounce/start.sh
```

Default port: 8001. Check /health (HTTP process liveness) and /ready (worker readiness and busy flag). Warm-up uses the bundled say-that-again WAV. The launcher sets offline Hugging Face/Transformers flags and Piper TTS. Stop with Ctrl+C.

After validation, set OPENPRONOUNCE_URL=http://127.0.0.1:8001 in the local NestJS environment and restart the API. Keep OPENPRONOUNCE_TIMEOUT_MS=60000. Do not commit local secrets.

Periodic warm-up defaults to 600 seconds of inactivity; set OPENPRONOUNCE_IDLE_WARMUP_SECONDS=0 to disable it. It uses the same single-flight worker and bundled WAV, resets the idle timer after inference, and can cause a concurrent real request to receive 503. Timing logs report setup, FFmpeg, loading, inference, encoding and IPC without recording content.

## Contract and limits

POST /pronunciation accepts multipart file, expected_text and lang=en. WAV/M4A only, 10 MiB application-level file limit, 500-character reference limit, 30-second decoded recording limit. The file-size check is after multipart parsing; this is not a public ingress security boundary.

HTTP 503 indicates busy/unavailable; HTTP 504 indicates inference deadline exceeded. The supervisor uses a 40-second response deadline and a separate 5-second IPC send deadline. The worker is restarted and warmed after a crash or deadline. NestJS preserves 503/504 and maps other upstream failures to 502. Do not automatically retry without a bounded policy.

## Tests

```bash
cd tools/openpronounce
python3 -m unittest -v test_supervisor
```

These Linux tests use fake workers and require no models or third-party Python packages. They cover success, concurrency, crash recovery and timeout recovery. CI runs the same suite.

## Local validation (2026-12-20)

- Fake worker tests: 4/4; Python compilation passed.
- Real model readiness and health: HTTP 200.
- WAV integration: 6/6; five matching references and one mismatched reference.
- Sequential stress: 50/50; mean 4.064 s, P95 5.025 s, max 5.155 s.
- Concurrent request: 503 in 13 ms; health during inference: 200 in 4 ms; original request: 200 in 6.266 s.
- NestJS unit tests: 21/21.

- Idle soak without periodic warm-up: HTTP 200, reliable, 20.179 s (latency target failed); subsequent five requests 3.292–3.520 s.
- Idle soak with 600-second warm-up: HTTP 200, reliable, 3.801 s, unchanged score 78.1. Observed periodic warm-up 3.628 s. Full soak worker PID history not verified.

Pending: new scheduler tests execution, mobile M4A end-to-end validation, fresh provisioning and license review. Fake-worker recovery tests do not prove recovery from every real-model failure. No human pronunciation accuracy claim is made by these benchmarks.
