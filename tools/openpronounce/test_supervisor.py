"""Supervisor tests without downloading or loading models."""
import asyncio
import os
import time
import unittest

from supervisor import Deadline, Supervisor, Unavailable


def fake_worker(conn, scratch):
    os.setsid()
    conn.send(("ready", None))
    while True:
        try:
            _, _, text = conn.recv()
        except EOFError:
            return
        if text == "hang":
            time.sleep(60)
        elif text == "crash":
            os._exit(7)
        elif text == "slow":
            time.sleep(0.3)
        elif text == "Could you say that again?":
            conn.send(("ok", {"reliable": True}))
            continue
        conn.send(("ok", {"text": text}))


class SupervisorTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.worker = Supervisor(target=fake_worker, response_timeout=1, idle_warmup_seconds=0)
        self.worker.start()
        await self.wait_ready()

    async def asyncTearDown(self):
        await self.worker.close()

    async def wait_ready(self):
        async with asyncio.timeout(15):
            while not self.worker.ready:
                await asyncio.sleep(0.05)

    async def test_success(self):
        self.assertEqual(await self.worker.assess(b"x", ".wav", "ok"), {"text": "ok"})

    async def test_concurrency(self):
        task = asyncio.create_task(self.worker.assess(b"x", ".wav", "slow"))
        try:
            await asyncio.sleep(0.05)
            with self.assertRaises(Unavailable):
                await self.worker.assess(b"x", ".wav", "second")
        finally:
            await task

    async def test_timeout_recovery(self):
        old_pid = self.worker.process.pid
        scratch = self.worker.scratch
        with self.assertRaises(Deadline):
            await self.worker.assess(b"x", ".wav", "hang")
        self.assertFalse(os.path.exists(scratch))
        await self.wait_ready()
        self.assertNotEqual(self.worker.process.pid, old_pid)
        self.assertEqual(await self.worker.assess(b"x", ".wav", "ok"), {"text": "ok"})

    async def test_idle_warmup(self):
        old_pid = self.worker.process.pid
        previous = self.worker.last_activity
        self.worker.idle_warmup_seconds = 0.1
        async with asyncio.timeout(5):
            while self.worker.last_activity == previous:
                await asyncio.sleep(0.05)
        self.worker.idle_warmup_seconds = 0
        self.assertEqual(self.worker.process.pid, old_pid)
        self.assertTrue(self.worker.ready)
        self.assertFalse(self.worker.busy)

    async def test_disabled_warmup(self):
        previous = self.worker.last_activity
        await asyncio.sleep(0.6)
        self.assertEqual(self.worker.last_activity, previous)

    async def test_cancel_recovery(self):
        old_pid = self.worker.process.pid
        scratch = self.worker.scratch
        task = asyncio.create_task(self.worker.assess(b"x", ".wav", "hang"))
        await asyncio.sleep(0.1)
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        self.assertFalse(self.worker.ipc_tasks)
        self.assertFalse(os.path.exists(scratch))
        await self.wait_ready()
        self.assertNotEqual(self.worker.process.pid, old_pid)
        self.assertEqual(await self.worker.assess(b"x", ".wav", "ok"), {"text": "ok"})

    async def test_crash_recovery(self):
        old_pid = self.worker.process.pid
        with self.assertRaises(Unavailable):
            await self.worker.assess(b"x", ".wav", "crash")
        await self.wait_ready()
        self.assertNotEqual(self.worker.process.pid, old_pid)
        self.assertEqual(await self.worker.assess(b"x", ".wav", "ok"), {"text": "ok"})


if __name__ == "__main__":
    unittest.main()
