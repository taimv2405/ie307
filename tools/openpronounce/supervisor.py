"""Single-flight inference process with bounded deadlines and recovery."""
import asyncio
import logging
import math
import multiprocessing as mp
import os
import signal
import tempfile
import shutil
import time
from pathlib import Path

logger = logging.getLogger(__name__)


def child_main(conn, scratch):
    tempfile.tempdir = scratch
    # Isolate ffmpeg descendants too (WSL/Linux).
    os.setsid()
    try:
        from worker import assess_file, warmup
        warmup()
        conn.send(("ready", None))
        while True:
            data, suffix, text = conn.recv()
            try:
                conn.send(("ok", assess_file(data, suffix, text)))
            except Exception:
                logger.exception("Assessment failed")
                conn.send(("error", None))
    except EOFError:
        pass
    except Exception:
        logger.exception("Worker failed")
    finally:
        conn.close()


class Unavailable(Exception):
    pass


class Deadline(Exception):
    pass


class Supervisor:
    def __init__(self, target=child_main, response_timeout=40, idle_warmup_seconds=None):
        self.idle_warmup_seconds = float(os.getenv("OPENPRONOUNCE_IDLE_WARMUP_SECONDS", "600")) if idle_warmup_seconds is None else idle_warmup_seconds
        if not math.isfinite(self.idle_warmup_seconds) or self.idle_warmup_seconds < 0:
            raise ValueError("Idle warm-up interval must be finite and nonnegative")
        self.ipc_tasks = set()
        self.last_activity = time.monotonic()
        self.target = target
        self.response_timeout = response_timeout
        self.process = None
        self.conn = None
        self.ready = False
        self.busy = False
        self.closed = False
        self.monitor = None
        self.ctx = mp.get_context("spawn")
        self.scratch = None
        self.lifecycle = asyncio.Lock()

    async def ipc(self, operation, timeout, *args):
        task = asyncio.create_task(asyncio.to_thread(operation, *args))
        self.ipc_tasks.add(task)
        try:
            return await asyncio.wait_for(asyncio.shield(task), timeout)
        finally:
            if task.done():
                self.ipc_tasks.discard(task)

    async def receive(self, timeout):
        try:
            return await self.ipc(self.conn.recv, timeout)
        except asyncio.TimeoutError as exc:
            raise Deadline() from exc
        except (EOFError, OSError) as exc:
            raise Unavailable("Worker disconnected") from exc

    async def stop_worker(self):
        async with self.lifecycle:
            cleanup = asyncio.create_task(self._stop_worker())
            try:
                await asyncio.shield(cleanup)
            except asyncio.CancelledError:
                await cleanup
                raise

    async def _stop_worker(self):
        self.ready = False
        process, conn = self.process, self.conn

        if process:
            if process.pid is not None and process.is_alive():
                try:
                    if os.getpgid(process.pid) == process.pid:
                        os.killpg(process.pid, signal.SIGKILL)
                    else:
                        process.kill()
                except ProcessLookupError:
                    pass
            if process.pid is not None:
                await asyncio.to_thread(process.join, 5)
                if process.is_alive():
                    raise RuntimeError("Worker could not be stopped")
            process.close()
        if self.ipc_tasks:
            await asyncio.gather(*self.ipc_tasks, return_exceptions=True)
            self.ipc_tasks.clear()
        if conn:
            conn.close()
        self.process = self.conn = None
        if self.scratch:
            await asyncio.to_thread(shutil.rmtree, self.scratch, True)
            self.scratch = None

    async def maintain(self):
        while not self.closed:
            try:
                if not self.busy and (not self.ready or not self.process.is_alive()):
                    await self.stop_worker()
                    if self.closed:
                        return
                    self.scratch = tempfile.mkdtemp(prefix="ie307-worker-")
                    parent, child = self.ctx.Pipe()
                    self.conn = parent
                    self.process = self.ctx.Process(target=self.target, args=(child, self.scratch))
                    try:
                        self.process.start()
                    finally:
                        child.close()
                    status, _ = await self.receive(120)
                    if status != "ready":
                        raise Unavailable("Warm-up failed")
                    self.ready = True
                    self.last_activity = time.monotonic()
                elif (self.idle_warmup_seconds > 0 and not self.busy
                      and self.ready and time.monotonic() - self.last_activity >= self.idle_warmup_seconds):
                    sample = Path(__file__).resolve().parents[2] / "apps/mobile/assets/audio/speaking/say-that-again.wav"
                    logger.warning("Idle warm-up started")
                    started = time.monotonic()
                    result = await self.assess(sample.read_bytes(), ".wav", "Could you say that again?")
                    if not result.get("reliable"):
                        raise RuntimeError("Idle warm-up unreliable")
                    logger.warning("Idle warm-up completed in %.3fs", time.monotonic() - started)
            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("Worker startup/recovery failed")
                await self.stop_worker()
                await asyncio.sleep(5)
            await asyncio.sleep(0.25)

    def start(self):
        self.monitor = asyncio.create_task(self.maintain())

    async def close(self):
        self.closed = True
        if self.monitor:
            self.monitor.cancel()
            await asyncio.gather(self.monitor, return_exceptions=True)
        await self.stop_worker()

    async def assess(self, data, suffix, text):
        if self.closed or self.busy or not self.ready or not self.process.is_alive():
            raise Unavailable("Worker busy or not ready")
        self.busy = True
        started = time.monotonic()
        try:
            # Pipe writes can block; keep them outside the event loop.
            await self.ipc(self.conn.send, 5, (data, suffix, text))
            sent = time.monotonic()
            status, result = await self.receive(self.response_timeout)
            logger.warning("IPC timing send=%.3fs response=%.3fs", sent-started, time.monotonic()-sent)
            if status != "ok":
                raise ValueError("Assessment failed")
            return result
        except (Deadline, asyncio.TimeoutError):
            await self.stop_worker()
            raise Deadline()
        except (EOFError, OSError, Unavailable, asyncio.CancelledError):
            await self.stop_worker()
            raise
        finally:
            self.last_activity = time.monotonic()
            self.busy = False
