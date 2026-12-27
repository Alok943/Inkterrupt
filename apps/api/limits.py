"""Public access tiers, spending limits and socket slots. Enforced only when INKTERRUPT_ENV=prod.

State lives in this process and one SQLite file, so run a single worker and a single instance.
"""
import hashlib
import hmac
import ipaddress
import logging
import os
import re
import secrets
import sqlite3
import tempfile
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

log = logging.getLogger(__name__)

IST = timezone(timedelta(hours=5, minutes=30))
WINDOW = 6 * 3600
DEVICE, JUDGE = "ink_did", "ink_vip"
YEAR, WEEK = 365 * 86400, 7 * 86400
LOCAL = "http://127.0.0.1:8765,http://localhost:8765,http://127.0.0.1:5173"

HOLD_BYTES = 480_000  # 15 seconds of 16 kHz 16-bit mono.
PCM_SECOND = 32_000
IDLE_SECONDS = 180
IP_FACTOR = 3  # One address can hold several learners, for example a school or a mobile carrier.
STT_PER_TURN = 30  # Seconds of audio per allowed turn, so empty holds are bounded too.
SLOTS = {"public": 6, "vip": 4, "byok": 6}
SLOTS_PER_IP = {"public": 1, "vip": 3, "byok": 3}
SPEECH_CHARS = {"public": 650, "vip": 1400, "byok": 1400}
DAILY = {  # Speech characters, recognition seconds and answers per IST day.
    "public": {"tts": 60_000, "stt": 3_600, "turns": 300},
    "vip": {"tts": 150_000, "stt": 9_000, "turns": 750},
}
NAMES = {"tts": "TTS_CHARS", "stt": "STT_SECONDS", "turns": "TURNS"}

REASONS = {
    "busy": "All demo lines busy. Retry in 30 seconds or try an interactive lab.",
    "turns": "You have used your free voice questions for now. The interactive labs stay open.",
    "pool": "Daily public voice budget reached. It resets at midnight IST. The interactive labs stay open.",
    "vip": "The judge voice budget for today is used up. It resets at midnight IST.",
    "mode": "Live voice on the public demo uses hold to talk. Open the voice playground to ask a question.",
    "idle": "Session closed after 3 minutes of inactivity.",
    "key": "That Sarvam API key could not be read. Check it and try again.",
}

_boot_secret = secrets.token_hex(32)


def enforced():
    return os.getenv("INKTERRUPT_ENV", "dev").strip() == "prod"


def allowed_origins():
    raw = os.getenv("INKTERRUPT_ALLOWED_ORIGINS") or LOCAL
    return {value.strip().rstrip("/") for value in raw.split(",") if value.strip()}


def _number(name, default):
    raw = os.getenv(name, "").strip()
    # A typo must not remove a spending cap.
    return int(raw) if raw.isascii() and raw.isdecimal() else default


def public_turns():
    return _number("INKTERRUPT_PUBLIC_TURNS_6H", 4)


def daily_limit(tier, field):
    return _number(f"INKTERRUPT_{tier.upper()}_DAILY_{NAMES[field]}", DAILY[tier][field])


# Identity

def _sign(purpose, value):
    secret = os.getenv("INKTERRUPT_COOKIE_SECRET", "").strip() or _boot_secret
    return hmac.new(secret.encode(), f"{purpose}:{value}".encode(), hashlib.sha256).hexdigest()


def _same(a, b):
    return hmac.compare_digest(a.encode("utf-8", "replace"), b.encode("utf-8", "replace"))


def _judge_token():
    return os.getenv("INKTERRUPT_JUDGE_TOKEN", "").strip()


def new_device():
    value = secrets.token_hex(16)
    return f"{value}.{_sign(DEVICE, value)}"


def device(cookies):
    value, _, signature = cookies.get(DEVICE, "").partition(".")
    return value if value and _same(signature, _sign(DEVICE, value)) else None


def judge_cookie(token):
    """A signed week of judge access, or None. Changing the token ends existing access."""
    expected = _judge_token()
    if not expected or not _same(token, expected):
        return None
    until = str(int(time.time()) + WEEK)
    return f"{until}.{_sign(JUDGE, until + ':' + expected)}"


def is_judge(cookies):
    until, _, signature = cookies.get(JUDGE, "").partition(".")
    expected = _judge_token()
    return bool(expected and until.isascii() and until.isdecimal() and len(until) < 12
                and _same(signature, _sign(JUDGE, until + ":" + expected)) and int(until) > time.time())


def client_ip(connection):
    """The rightmost forwarded address is the one our own proxy wrote. Everything left of it is client text.

    Set INKTERRUPT_CLIENT_IP_HEADER only on a host that always overwrites that header, such as
    Fly-Client-IP on Fly. Cloud Run passes a forged copy straight through.
    """
    value = connection.client.host if connection.client else ""
    if os.getenv("INKTERRUPT_TRUST_PROXY") == "1":
        name = os.getenv("INKTERRUPT_CLIENT_IP_HEADER", "").strip()
        if name:
            value = connection.headers.get(name) or value
        elif forwarded := connection.headers.getlist("x-forwarded-for"):
            value = forwarded[-1].rpartition(",")[2].strip() or value
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return value[:64]
    if address.version == 6:
        if address.ipv4_mapped:
            return str(address.ipv4_mapped)
        # One home or phone owns a whole /64.
        return str(ipaddress.ip_network((address, 64), strict=False))
    return str(address)


def valid_key(value):
    return isinstance(value, str) and re.fullmatch(r"[\x21-\x7e]{1,128}", value) is not None


# Usage

class Store:
    def __init__(self, path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, isolation_level=None, check_same_thread=False)
        self.db.executescript(
            "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2000;"
            "CREATE TABLE IF NOT EXISTS client(key TEXT, at REAL, turns INTEGER, stt REAL);"
            "CREATE INDEX IF NOT EXISTS client_key ON client(key, at);"
            "CREATE TABLE IF NOT EXISTS daily(day TEXT, tier TEXT, tts INTEGER DEFAULT 0,"
            " stt REAL DEFAULT 0, turns INTEGER DEFAULT 0, PRIMARY KEY(day, tier));"
        )

    def used(self, key):
        return self.db.execute("SELECT COALESCE(SUM(turns),0), COALESCE(SUM(stt),0) FROM client "
                               "WHERE key=? AND at>?", (key, time.time() - WINDOW)).fetchone()

    def today(self, tier):
        row = self.db.execute("SELECT tts, stt, turns FROM daily WHERE day=? AND tier=?",
                              (_day(), tier)).fetchone() or (0, 0, 0)
        return dict(zip(("tts", "stt", "turns"), row))

    def add(self, tier, keys, *, tts=0, stt=0, turns=0):
        now = time.time()
        if stt or turns:
            self.db.execute("DELETE FROM client WHERE at<=?", (now - WINDOW,))
            self.db.executemany("INSERT INTO client VALUES(?,?,?,?)", [(key, now, turns, stt) for key in keys])
        self.db.execute(
            "INSERT INTO daily VALUES(?,?,?,?,?) ON CONFLICT(day, tier) DO UPDATE SET "
            "tts=tts+excluded.tts, stt=stt+excluded.stt, turns=turns+excluded.turns",
            (_day(), tier, tts, stt, turns))


def _day():
    return datetime.fromtimestamp(time.time(), IST).date().isoformat()


_stores = {}


def store():
    path = os.getenv("INKTERRUPT_USAGE_DB") or str(Path(tempfile.gettempdir()) / "inkterrupt-usage.db")
    if path not in _stores:
        _stores[path] = Store(path)
    return _stores[path]


class Meter:
    """One visitor's allowance. A visitor's own key is never counted against our budgets."""

    def __init__(self, tier, ip, did=None):
        self.tier = tier
        # Addresses are stored only as keyed hashes.
        self.keys = {"ip:" + _sign("ip", ip): IP_FACTOR}
        if did and tier == "public":
            self.keys["did:" + did] = 1
        self.close_code = 1000

    @classmethod
    def of(cls, connection, byok=False):
        tier = "byok" if byok else "vip" if is_judge(connection.cookies) else "public"
        return cls(tier, client_ip(connection), device(connection.cookies))

    def pool_open(self):
        if self.tier == "byok":
            return True
        used = store().today(self.tier)
        return all(used[field] < daily_limit(self.tier, field) for field in used)

    def remaining(self):
        """Free turns left, or None when turns are not limited. The stricter of device and address wins."""
        if self.tier != "public":
            return None
        turns, left = public_turns(), []
        for key, factor in self.keys.items():
            used, stt = store().used(key)
            left.append(0 if stt >= turns * factor * STT_PER_TURN else turns * factor - used)
        return max(0, min(turns, *left))

    def refusal(self):
        if not self.pool_open():
            return "pool" if self.tier == "public" else "vip"
        return "turns" if self.remaining() == 0 else None

    def reserve(self):
        """Count one answer before any paid generation, or say why not."""
        if self.tier == "byok":
            return None
        db = store().db
        db.execute("BEGIN IMMEDIATE")
        try:
            reason = self.refusal()
            if not reason:
                store().add(self.tier, self.client_keys(), turns=1)
            db.execute("COMMIT")
        except BaseException:
            db.execute("ROLLBACK")
            raise
        return reason

    def client_keys(self):
        return list(self.keys) if self.tier == "public" else []

    def heard(self, pcm_bytes):
        if pcm_bytes and self.tier != "byok":
            store().add(self.tier, self.client_keys(), stt=pcm_bytes / PCM_SECOND)

    def spoke(self, chars):
        if self.tier != "byok":
            store().add(self.tier, [], tts=chars)

    def quota(self):
        return {"type": "quota", "remainingTurns": self.remaining(), "publicPoolOpen": self.pool_open()}

    def status(self):
        public = Meter("public", "")
        return {"tier": self.tier, "remainingTurns": self.remaining(),
                "maxTurns": public_turns() if self.tier == "public" else None,
                "publicPoolOpen": public.pool_open(), "byokAllowed": True}


class SpeechBudget:
    """Caps the characters synthesized for one answer, at a sentence boundary where possible."""

    def __init__(self, meter, measure=len):
        self.meter, self.measure = meter, measure
        self.left = SPEECH_CHARS[meter.tier]
        self.started = self.done = False

    def take(self, text):
        if self.done:
            return ""
        if self.measure(text) > self.left:
            self.done = True
            if self.started:
                return ""
            # The first piece alone is too long. Speak what fits rather than nothing.
            head = text[:self.left]
            ends = [m.end() for m in re.finditer(r"[।?!]+|\.(?=\s)", head)] or [m.start() for m in re.finditer(r"\s", head)]
            text = head[:ends[-1]] if ends else head
        self.started = True
        size = self.measure(text)
        self.left -= size
        self.meter.spoke(size)
        return text


# Active sockets. One event loop owns these, so check and add cannot interleave.
_active = Counter()


def acquire(meter):
    """A release function, or None when the tier or this visitor has no free line."""
    tier = meter.tier
    names = [f"{tier}:{key}" for key in meter.keys]
    if _active[tier] >= SLOTS[tier] or any(_active[name] >= SLOTS_PER_IP[tier] for name in names):
        return None
    _active.update([tier, *names])

    def release():
        nonlocal names
        if names is None:
            return
        for name in [tier, *names]:
            _active[name] -= 1
            if _active[name] <= 0:
                del _active[name]
        names = None

    return release
