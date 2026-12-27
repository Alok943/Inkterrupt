"""Connection reuse and early opening. No provider calls."""
import asyncio
from contextlib import asynccontextmanager
from types import SimpleNamespace as N

from fastapi.testclient import TestClient
import httpx
import pytest

from apps.api import connections, http_voice, main
from apps.api.recognizer import HoldToTalkRecognizer

warm = connections.warm  # The real one. conftest.py replaces it inside each test.


class Sockets:
    """Each delay is how long one attempt takes to open. None is refused at once."""
    def __init__(self, *delays):
        self.delays, self.opened, self.closed = delays, 0, []

    @asynccontextmanager
    async def __call__(self):
        number, self.opened = self.opened, self.opened + 1
        delay = self.delays[number]
        if delay is None:
            raise ConnectionError(number)
        await asyncio.sleep(delay)
        try:
            yield number
        finally:
            self.closed.append(number)


@pytest.mark.parametrize("delays,winner,opened", [((0,), 0, 1), ((30, 0), 1, 2), ((.05, 30), 0, 2), ((.05, None), 0, 2)])
def test_a_slow_socket_gets_one_backup(delays, winner, opened):
    async def scenario():
        sockets = Sockets(*delays)
        async with asyncio.timeout(2):
            async with connections.hedged(sockets, after=.02) as stream:
                assert stream == winner
                assert sockets.closed == []
        await asyncio.sleep(0)
        assert sockets.opened == opened and sockets.closed == [winner]
    asyncio.run(scenario())


def test_a_refused_socket_is_not_repeated():
    async def scenario():
        sockets = Sockets(None, 0)
        with pytest.raises(ConnectionError):
            async with connections.hedged(sockets, after=.02):
                pass
        assert sockets.opened == 1
    asyncio.run(scenario())


@pytest.mark.parametrize("delays", [(30, 30), (0,)])
def test_interruption_closes_every_attempt(delays):
    async def scenario():
        sockets = Sockets(*delays)

        async def use():
            async with connections.hedged(sockets, after=.01):
                await asyncio.Event().wait()
        task = asyncio.create_task(use())
        await asyncio.sleep(.05)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        await asyncio.sleep(.01)
        assert not connections._background
        assert sockets.closed == ([0] if delays == (0,) else [])
    asyncio.run(scenario())


def test_failure_inside_the_socket_is_reported():
    async def scenario():
        sockets = Sockets(0)
        with pytest.raises(ZeroDivisionError):
            async with connections.hedged(sockets):
                1 / 0
        await asyncio.sleep(.01)
        assert sockets.closed == [0]
    asyncio.run(scenario())


@pytest.mark.parametrize("failure", [None, httpx.ConnectError("lost"), RuntimeError("closed")])
def test_warm_up_sends_no_key_and_never_fails(failure):
    async def scenario():
        requests = []

        def respond(request):
            requests.append(request)
            if failure:
                raise failure
            return httpx.Response(404)
        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
            await warm(client)
        assert len(requests) == 2
        assert all(r.method == "GET" and not r.content and "api-subscription-key" not in r.headers for r in requests)
    asyncio.run(scenario())


def test_replies_share_the_session_pool():
    async def scenario():
        served = []

        def respond(request):
            served.append(request.headers["api-subscription-key"])
            return httpx.Response(200, headers={"content-type": "audio/pcm"}, content=b"ab")

        async def ignore(*_):
            pass
        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as pool:
            for _ in range(2):
                phrases = asyncio.Queue()
                for item in ("Hello.", None):
                    phrases.put_nowait(item)
                await http_voice.stream_reply(phrases, ignore, ignore, "mock", "model", "voice", pool=pool)
            assert not pool.is_closed
        assert served == ["mock", "mock"]
    asyncio.run(scenario())


def recognizer(plan):
    """plan holds the seconds each stream needs to open. None is refused."""
    started = []

    @asynccontextmanager
    async def connect():
        delay = plan[len(started)]
        started.append(delay)
        if delay is None:
            raise ConnectionError
        await asyncio.sleep(delay)

        class Stream:
            async def send_realtime_speech_start(self, _):
                pass

            async def __aiter__(self):
                await asyncio.Event().wait()
                yield
        yield Stream()
    return HoldToTalkRecognizer(connect), started


def test_session_starts_before_recognition_is_ready():
    async def scenario():
        stt, started = recognizer([.05])
        async with asyncio.timeout(1):
            async with stt:
                assert stt._stream is None  # A typed question can already run.
                await stt.send_realtime_speech_start(None)  # Speech waits for the same stream.
                assert stt._stream and started == [.05] and stt.reconnects == 0
    asyncio.run(scenario())


def test_refused_access_still_ends_the_session():
    async def scenario():
        stt, _ = recognizer([None])
        async with asyncio.timeout(1):
            async with stt:
                with pytest.raises(ConnectionError):
                    async for _ in stt:
                        pass
    asyncio.run(scenario())


def test_language_change_opens_the_next_stream_early():
    async def scenario():
        stt, started = recognizer([0, 0, None, 0])
        async with asyncio.timeout(1):
            async with stt:
                await stt.send_realtime_speech_start(None)
                stt._waiting = False
                stt.reset()
                await asyncio.sleep(.01)
                assert stt._stream and len(started) == 2
                await stt.send_realtime_speech_start(None)
                assert len(started) == 2 and stt.reconnects == 0
                stt._waiting = False
                stt.reset()  # Refused in the background. The next question tries again.
                await asyncio.sleep(.01)
                assert stt._stream is None and stt._events.empty()
                await stt.send_realtime_speech_start(None)
                assert stt._stream and stt.reconnects == 1
    asyncio.run(scenario())


def test_typed_question_is_answered_while_recognition_opens(monkeypatch):
    @asynccontextmanager
    async def never(**_):
        await asyncio.Event().wait()
        yield

    async def answer(client, question, send, *, pool, **_):
        assert not pool.is_closed
        pools.append(pool)
        await send("text", "Hello.")
        await send("audio", "AAAA")
        await send("complete", True)

    pools = []
    monkeypatch.setattr(main, "key", lambda: "test")
    monkeypatch.setattr(main, "answer", answer)
    monkeypatch.setattr(main, "AsyncSarvamAI", lambda **_: N(speech_to_text_realtime_streaming=N(connect=never)))
    url = "/ws?topic=open&level=10&playground=1&pushToTalk=1"
    with TestClient(main.app) as browser, browser.websocket_connect(url, headers={"origin": "http://localhost:8765"}) as ws:
        assert ws.receive_json()["type"] == "ready"
        for _ in range(2):
            ws.send_json({"type": "playground.ask", "text": "Why?", "focus": None, "visible": []})
            while ws.receive_json()["type"] != "complete":
                pass
    assert pools[0] is pools[1] and pools[0].is_closed
