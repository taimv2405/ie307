#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENPRONOUNCE_DEVICE=cpu
export OPENPRONOUNCE_TTS=piper
export OPENPRONOUNCE_TTS_VOICE=en_US-lessac-medium
export HF_HUB_OFFLINE=1
export TRANSFORMERS_OFFLINE=1
exec python -m uvicorn server:app --host 127.0.0.1 --port "${PORT:-8001}" --workers 1
