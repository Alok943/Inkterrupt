"""Speech recognition that outlives provider timeouts in hold-to-talk mode.

Sarvam closes a recognition stream after 60 seconds without audio. Hold to talk sends no
audio while the learner listens, reads or pauses, so a closed stream there is normal.
Reconnect on the next question instead of ending the lesson.
"""
import asyncio
from types import SimpleNamespace

from .connections import hedged

FAILED = SimpleNamespace(event="error")
_closing = set()  # Keeps a stream alive until its own close handshake finishes.


class HoldToTalkRecognizer:
    def __init__(self, connect):
        self._connect = connect  # Returns a new async context manager for one stream.
        self._events = asyncio.Queue()
        self._reader = None
        self._stream = None
        self._opening = None  # The first stream, or one opened early after a language change.
        self._proven = False  # Access has worked at least once.
        self._waiting = False  # A question was started and has no transcript yet.
        self.reconnects = 0

    async def __aenter__(self):
        # A typed question needs no recognition, so do not make it wait. Bad access still ends the
        # session, through the event reader.
        self._open_early()
        return self

    async def __aexit__(self, *_):
        self._close()

    async def __aiter__(self):
        while True:
            event = await self._events.get()
            if isinstance(event, Exception):
                raise event
            yield event

    def _open_early(self):
        async def run():
            try:
                await self._open()
            except Exception as exc:
                # Later streams are retried by the next question.
                if not self._proven:
                    self._events.put_nowait(exc)
        self._opening = asyncio.create_task(run())

    async def _open(self):
        ready = asyncio.get_running_loop().create_future()
        self._reader = asyncio.create_task(self._read(ready))
        try:
            self._stream = await ready
            self._proven = True
        except asyncio.CancelledError:
            self._reader.cancel()
            raise

    def _close(self):
        # Do not wait. The learner may already have left, and a slow close must not delay a question.
        if self._opening:
            self._opening.cancel()
            self._opening = None
        reader, self._reader, self._stream = self._reader, None, None
        if reader and not reader.done():
            _closing.add(reader)
            reader.add_done_callback(_closing.discard)
            reader.cancel()

    async def _read(self, ready):
        me = asyncio.current_task()
        try:
            async with hedged(self._connect) as stream:
                if not ready.done():
                    ready.set_result(stream)
                async for event in stream:
                    if event.event == "error":
                        if getattr(event, "is_fatal", True):
                            break
                        continue
                    if event.event == "transcript.final":
                        self._waiting = False
                    self._events.put_nowait(event)
        except Exception as exc:
            if not ready.done():
                ready.set_exception(exc)
                return
        finally:
            if self._reader is me:
                self._stream = None
                if self._waiting:
                    self._waiting = False
                    self._events.put_nowait(FAILED)

    def reset(self):
        """Open a fresh stream now, for example after a language change. The next question reuses it."""
        if not self._waiting:
            self._close()
            self._open_early()

    async def send_realtime_speech_start(self, message):
        self._waiting = False
        if self._opening:
            await asyncio.wait([self._opening])
            self._opening = None
        for _ in range(2):
            if self._stream is None:
                self._close()
                self.reconnects += 1
                try:
                    await self._open()
                except Exception:
                    self._events.put_nowait(FAILED)
                    return
            try:
                await self._stream.send_realtime_speech_start(message)
                self._waiting = True
                return
            except Exception:
                self._stream = None  # Closed just now. Try one fresh stream.
        self._events.put_nowait(FAILED)

    async def _send(self, name, message):
        # The reader reports a lost stream once. Later frames of that question are dropped.
        if self._stream is None or not self._waiting:
            return
        try:
            await getattr(self._stream, name)(message)
        except Exception:
            if self._waiting:
                self._waiting = False
                self._stream = None
                self._events.put_nowait(FAILED)

    async def send_realtime_audio_input(self, message):
        await self._send("send_realtime_audio_input", message)

    async def send_realtime_speech_end(self, message):
        await self._send("send_realtime_speech_end", message)
