"""Public limits, end to end through the real endpoint. No network calls."""
import asyncio
import json
import time
from contextlib import asynccontextmanager
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from starlette.requests import HTTPConnection
from starlette.websockets import WebSocketDisconnect

from apps.api import limits, main

HOME = "https://demo.test"
WS = "wss://demo.test"  # Secure cookies are only sent to the same host over TLS.
URL = WS + "/ws?topic=open&level=10&playground=1&pushToTalk=1"
JUDGE = "judge-token-for-tests"


class Stt:
    def __init__(self):
        self.finals = asyncio.Queue()
        self.audio = self.ends = 0

    async def send_realtime_speech_start(self, _): pass

    async def send_realtime_audio_input(self, _):
        self.audio += 1

    async def send_realtime_speech_end(self, _):
        self.ends += 1
        await self.finals.put(SimpleNamespace(event="transcript.final", text="Why?"))

    async def __aiter__(self):
        while True:
            yield await self.finals.get()


@pytest.fixture
def prod(monkeypatch, tmp_path):
    for name, value in {
        "ENV": "prod", "TRUST_PROXY": "1", "ALLOWED_ORIGINS": HOME + ", https://two.test/",
        "COOKIE_SECRET": "test", "JUDGE_TOKEN": JUDGE, "USAGE_DB": str(tmp_path / "usage.db"),
    }.items():
        monkeypatch.setenv("INKTERRUPT_" + name, value)
    for name in ("PUBLIC_TURNS_6H", "PUBLIC_DAILY_TTS_CHARS", "VIP_DAILY_TTS_CHARS", "CLIENT_IP_HEADER"):
        monkeypatch.delenv("INKTERRUPT_" + name, raising=False)
    limits._active.clear()
    seen = SimpleNamespace(keys=[], stt=[], answers=[])

    def sarvam(api_subscription_key, **_):
        seen.keys.append(api_subscription_key)

        @asynccontextmanager
        async def connect(**_):
            seen.stt.append(Stt())
            yield seen.stt[-1]
        return SimpleNamespace(speech_to_text_realtime_streaming=SimpleNamespace(connect=connect))

    async def answer(client, question, send, *, budget=None, secret=None, **_):
        seen.answers.append(secret)
        await send("text", budget.take("Because.") if budget else "Because.")
        await send("audio", "AAAA")
        await send("complete", True)

    monkeypatch.setattr(main, "key", lambda: "server-key")
    monkeypatch.setattr(main, "AsyncSarvamAI", sarvam)
    monkeypatch.setattr(main, "answer", answer)
    yield seen
    for opened in limits._stores.values():
        opened.db.close()
    limits._stores.clear()
    limits._active.clear()


def browser(ip="203.0.113.5"):
    return TestClient(main.app, base_url=HOME, headers={"origin": HOME, "x-forwarded-for": ip})


def until(ws, kind):
    while (message := ws.receive_json())["type"] != kind:
        assert message["type"] != "limit", message
    return message


def ask(ws):
    ws.send_text("speech_start")
    ws.send_bytes(bytes(1280))
    ws.send_text("speech_end")
    quota = None
    while (message := ws.receive_json())["type"] != "complete" or quota is None:
        assert message["type"] != "limit", message
        quota = message if message["type"] == "quota" else quota
        if message["type"] == "complete" and quota is None:
            return until(ws, "quota")
    return quota


def refused(client, url=URL):
    with client.websocket_connect(url) as ws:
        message = ws.receive_json()
        assert message["type"] == "limit" and message["reason"]
        with pytest.raises(WebSocketDisconnect) as closed:
            ws.receive_json()
        assert closed.value.code == 4429
        return message["code"]


def connection(headers, host="10.0.0.1"):
    return HTTPConnection({"type": "http", "client": (host, 1),
                           "headers": [(k.encode(), v.encode()) for k, v in headers]})


def test_origins(prod):
    client = browser()
    for origin in (HOME, "https://two.test"):
        with client.websocket_connect("/ws?mode=probe", headers={"origin": origin}) as ws:
            assert ws.receive_json() == {"type": "ready"}
    for origin in ("https://evil.test", "http://localhost:8765", HOME + ".evil.test"):
        with pytest.raises(WebSocketDisconnect) as closed:
            with client.websocket_connect("/ws?mode=probe", headers={"origin": origin}):
                pass
        assert closed.value.code == 1008


def test_four_turns_then_device_and_address_limits(prod):
    client = browser()
    first = client.get("/api/health")
    assert first.json() == {"keyPresent": True, "tier": "public", "remainingTurns": 4, "maxTurns": 4,
                            "publicPoolOpen": True, "byokAllowed": True}
    cookie = first.headers["set-cookie"].lower()
    assert "httponly" in cookie and "secure" in cookie and "samesite=lax" in cookie
    assert "set-cookie" not in client.get("/api/health").headers
    with client.websocket_connect(URL) as ws:
        until(ws, "ready")
        assert [ask(ws)["remainingTurns"] for _ in range(4)] == [3, 2, 1, 0]
        ws.send_text("speech_start")  # A fifth hold.
        while (message := ws.receive_json())["type"] != "limit":
            pass
        assert message["code"] == "turns"
        with pytest.raises(WebSocketDisconnect) as closed:
            ws.receive_json()
        assert closed.value.code == 4429
    assert len(prod.answers) == 4
    assert refused(client) == "turns"
    # Clearing the cookie gives another device's share, never more than the address allows.
    for _ in range(2):
        client.cookies.clear()
        assert client.get("/api/health").json()["remainingTurns"] == 4
        with client.websocket_connect(URL) as ws:
            until(ws, "ready")
            for _ in range(4):
                ask(ws)
    client.cookies.clear()
    assert client.get("/api/health").json()["remainingTurns"] == 0
    assert refused(client) == "turns"
    assert browser("203.0.113.6").get("/api/health").json()["remainingTurns"] == 4


def test_window_rolls(prod, monkeypatch):
    meter = limits.Meter("public", "a", "d")
    assert [meter.reserve() for _ in range(5)] == [None] * 4 + ["turns"]
    now = time.time()
    monkeypatch.setattr(limits.time, "time", lambda: now + limits.WINDOW + 1)
    assert meter.reserve() is None


def test_public_pool_does_not_touch_judges(prod):
    limits.store().add("public", [], tts=60_000)
    client = browser()
    assert client.get("/api/health").json()["publicPoolOpen"] is False
    assert refused(client) == "pool"
    assert client.post("/api/unlock", json={"token": "wrong"}).status_code == 403
    for body in ('{"token": "\\ud800"}', '{"token": 1}', "[]", "x", "{}", ""):
        assert client.post("/api/unlock", content=body).status_code == 403
    assert refused(client) == "pool"
    unlocked = client.post("/api/unlock", json={"token": JUDGE})
    assert unlocked.status_code == 200 and JUDGE not in unlocked.headers["set-cookie"]
    status = client.get("/api/health").json()
    assert (status["tier"], status["remainingTurns"]) == ("vip", None)
    with client.websocket_connect(URL) as ws:
        until(ws, "ready")
        ws.send_text("speech_start")
        ws.send_bytes(bytes(1280))
        ws.send_text("speech_end")
        until(ws, "complete")
    assert limits.store().today("vip")["turns"] == 1
    assert limits.store().today("public")["turns"] == 0
    limits.store().add("vip", [], tts=150_000)
    assert refused(client) == "vip"


def test_judge_cookie_is_signed_expires_and_follows_the_token(prod, monkeypatch):
    value = limits.judge_cookie(JUDGE)
    assert limits.is_judge({limits.JUDGE: value})
    until_, _, signature = value.partition(".")
    for bad in ("", "9" * 11 + "." + signature, until_ + ".x", until_, limits.new_device()):
        assert not limits.is_judge({limits.JUDGE: bad})
    now = time.time()
    with monkeypatch.context() as later:
        later.setattr(limits.time, "time", lambda: now + limits.WEEK + 1)
        assert not limits.is_judge({limits.JUDGE: value})
    monkeypatch.setenv("INKTERRUPT_JUDGE_TOKEN", "rotated")
    assert not limits.is_judge({limits.JUDGE: value})
    monkeypatch.setenv("INKTERRUPT_JUDGE_TOKEN", "")
    assert limits.judge_cookie("") is None and not limits.is_judge({limits.JUDGE: value})


def test_client_address(monkeypatch):
    spoof = [("x-forwarded-for", "1.1.1.1, 2.2.2.2"), ("fly-client-ip", "3.3.3.3")]
    monkeypatch.delenv("INKTERRUPT_CLIENT_IP_HEADER", raising=False)
    monkeypatch.setenv("INKTERRUPT_TRUST_PROXY", "0")
    assert limits.client_ip(connection(spoof)) == "10.0.0.1"
    monkeypatch.setenv("INKTERRUPT_TRUST_PROXY", "1")
    assert limits.client_ip(connection(spoof)) == "2.2.2.2"
    assert limits.client_ip(connection([spoof[0], ("x-forwarded-for", "4.4.4.4")])) == "4.4.4.4"
    monkeypatch.setenv("INKTERRUPT_CLIENT_IP_HEADER", "Fly-Client-IP")
    assert limits.client_ip(connection(spoof)) == "3.3.3.3"
    a, b = (limits.client_ip(connection([], host)) for host in ("2001:db8::1", "2001:db8::ffff:2"))
    assert a == b == "2001:db8::/64"


def test_lines(prod, monkeypatch):
    client = browser()
    with client.websocket_connect(URL) as ws:
        until(ws, "ready")
        assert refused(client) == "busy"
        monkeypatch.setitem(limits.SLOTS, "public", 1)
        assert refused(browser("203.0.113.9")) == "busy"
        # A full public tier leaves judges their own lines.
        judge = browser("203.0.113.10")
        judge.post("/api/unlock", json={"token": JUDGE})
        with judge.websocket_connect(URL) as other:
            until(other, "ready")
    with client.websocket_connect(URL) as ws:  # Both lines were released on disconnect.
        until(ws, "ready")


def test_line_released_when_the_provider_fails(prod, monkeypatch):
    def broken(**_):
        raise RuntimeError("provider down")
    monkeypatch.setattr(main, "AsyncSarvamAI", broken)
    with pytest.raises(RuntimeError), browser().websocket_connect(URL) as ws:
        ws.receive_json()
    assert not limits._active


def test_public_needs_hold_to_talk(prod):
    client = browser()
    assert refused(client, WS + "/ws?topic=open&level=10") == "mode"
    client.post("/api/unlock", json={"token": JUDGE})
    with client.websocket_connect(WS + "/ws?topic=open&level=10") as ws:
        until(ws, "ready")


def test_hold_is_capped_and_answered(prod):
    client = browser()
    with client.websocket_connect(URL) as ws:
        until(ws, "ready")
        ws.send_text("speech_start")
        for _ in range(70):  # 560 KB
            ws.send_bytes(bytes(8000))
        until(ws, "input.capped")
        ws.send_text("speech_end")  # The learner lets go later.
        until(ws, "complete")
        ask(ws)  # The session is still usable.
    assert prod.stt[0].audio == 60 + 1 and prod.stt[0].ends == 2
    assert limits.store().today("public")["stt"] == pytest.approx(15.04)


def test_silent_holds_are_bounded(prod):
    meter = limits.Meter("public", "a", "d")
    meter.heard(120 * limits.PCM_SECOND)
    assert meter.refusal() == "turns"


def test_idle_socket_closes_and_frees_its_line(prod, monkeypatch):
    monkeypatch.setattr(limits, "IDLE_SECONDS", 0.3)
    with browser().websocket_connect(URL) as ws:
        until(ws, "ready")
        started = time.monotonic()
        while (message := ws.receive_json())["type"] != "limit":
            pass
        assert message["code"] == "idle" and time.monotonic() - started < 5
        with pytest.raises(WebSocketDisconnect) as closed:
            ws.receive_json()
        assert closed.value.code == 1000
    assert not limits._active


def test_own_key_stays_on_its_socket(prod, monkeypatch, tmp_path, capfd, caplog):
    caplog.set_level("DEBUG")
    monkeypatch.setenv("INKTERRUPT_REVIEW", "1")
    monkeypatch.setenv("INKTERRUPT_REVIEW_DIR", str(tmp_path / "review"))
    limits.store().add("public", [], tts=60_000)
    before = limits.store().today("public")
    client = browser()
    with client.websocket_connect(URL + "&byok=1") as ws:
        ws.send_json({"type": "auth", "x-sarvam-key": "visitor-secret"})
        until(ws, "ready")
        for _ in range(5):
            ws.send_text("speech_start")
            ws.send_bytes(bytes(1280))
            ws.send_text("speech_end")
            until(ws, "complete")
    assert prod.keys == ["visitor-secret"] and prod.answers == ["visitor-secret"] * 5
    assert limits.store().today("public") == before and limits.store().today("byok")["turns"] == 0
    out = capfd.readouterr()
    assert "visitor-secret" not in out.out + out.err + caplog.text
    assert not (tmp_path / "review").exists()
    assert all(b"visitor-secret" not in f.read_bytes() for f in tmp_path.rglob("*") if f.is_file())


@pytest.mark.parametrize("frame", ["speech_start", "[]", '{"type":"auth"}',
                                   json.dumps({"type": "auth", "x-sarvam-key": "a\nb"}),
                                   json.dumps({"type": "auth", "x-sarvam-key": "a" * 129})])
def test_bad_own_key_never_falls_back_to_ours(prod, frame):
    with browser().websocket_connect(URL + "&byok=1") as ws:
        ws.send_text(frame)
        assert ws.receive_json()["code"] == "key"
    assert not prod.keys and not limits._active


def test_local_server_has_no_limits(prod, monkeypatch):
    monkeypatch.setenv("INKTERRUPT_ENV", "dev")
    client = browser()
    assert client.get("/api/health").json() == {"keyPresent": True}
    with client.websocket_connect(URL) as ws:
        until(ws, "ready")
        for _ in range(6):
            ws.send_text("speech_start")
            ws.send_bytes(bytes(1280))
            ws.send_text("speech_end")
            until(ws, "complete")
    assert not limits._stores


def test_a_typo_keeps_the_cap(monkeypatch):
    monkeypatch.setenv("INKTERRUPT_PUBLIC_DAILY_TTS_CHARS", "60k")
    assert limits.daily_limit("public", "tts") == 60_000


REAL_ANSWER = main.answer


@pytest.mark.parametrize("sentences, spoken", [
    (["Short one. "] * 100, None),
    (["word " * 42 + "done. "] * 100, range(600, 651)),
    (["word " * 400], range(600, 651)),
])
def test_long_answers_stop_and_use_the_right_key(prod, monkeypatch, sentences, spoken):
    pulled, sent, keys = [], [], []

    async def tokens(client, messages):
        for part in sentences:
            pulled.append(part)
            yield part

    async def speech(phrases, send, mark, secret, *_, **__):
        keys.append(secret)
        while (phrase := await phrases.get()) is not None:
            sent.append(phrase)

    monkeypatch.setattr(main, "tutor_tokens", tokens)
    monkeypatch.setattr(main, "stream_reply", speech)
    monkeypatch.setattr(main, "http_model", lambda playground=False: "bulbul:v4-pro")

    async def send(*_): pass
    meter = limits.Meter("public", "a", "d")
    asyncio.run(REAL_ANSWER(None, "Why is the sky blue?", send, step=None, playground_focus="",
                            secret="visitor", budget=limits.SpeechBudget(meter)))
    if spoken is None:
        assert sent[:4] == ["Short one."] * 4
        assert len(sent) == 6 and sent[4]["kind"] == "quiz"
        assert sent[5] == sent[4]["labels"][0]
        assert len(pulled) <= 5
    else:
        assert sum(map(len, sent)) in spoken
    assert keys == ["visitor"]
    assert len(pulled) < 100  # The model stream stops too.
    # Only actual narration counts, never the silent quiz metadata.
    assert limits.store().today("public")["tts"] == sum(len(s) for s in sent if isinstance(s, str))
