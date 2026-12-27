"""Provider connections for one voice session.

A new connection costs about 200 ms. If its first packet is lost, the system waits 1, 3 or
7 seconds before trying again. Reuse connections, open them before they are needed, and give a
slow socket one backup attempt. Nothing billable is sent by any of this.
"""
import asyncio
from contextlib import asynccontextmanager

import httpx

API = "https://api.sarvam.ai/"
BACKUP_AFTER = 0.5  # Seconds. A normal speech socket opens in about 0.35.
_background = set()  # Keeps abandoned attempts alive until they have closed.


def pool():
    """Shared by text and speech requests. One per session, so visitors' keys never mix."""
    # The default drops an idle connection after 5 seconds, which is shorter than any reply.
    return httpx.AsyncClient(timeout=90, limits=httpx.Limits(max_keepalive_connections=4, keepalive_expiry=45))


async def warm(client, count=2):
    """Have one connection ready for text and one for speech. Sends no key. Never raises."""
    async def touch():
        try:
            await client.get(API, timeout=5)
        except (httpx.HTTPError, RuntimeError):
            pass  # The real request reports a real problem. RuntimeError means the pool has closed.
    await asyncio.gather(*(touch() for _ in range(count)))


def _abandon(task):
    def done(task):
        _background.discard(task)
        if not task.cancelled():
            task.exception()  # Already handled, or lost the race.
    _background.add(task)
    task.add_done_callback(done)
    task.cancel()


@asynccontextmanager
async def hedged(connect, after=BACKUP_AFTER):
    """Open connect(). If it is slow, try once more and keep whichever opens first."""
    release = asyncio.Event()

    async def hold(opened):
        # One task enters and leaves the socket, so its own cleanup stays in order.
        async with connect() as stream:
            opened.set_result(stream)
            await release.wait()

    attempts = {}

    def begin():
        opened = asyncio.get_running_loop().create_future()
        attempts[asyncio.create_task(hold(opened))] = opened

    winner, backup = None, False
    try:
        begin()
        while not winner:
            await asyncio.wait([*attempts, *attempts.values()], timeout=None if backup else after,
                               return_when=asyncio.FIRST_COMPLETED)
            winner = next((task for task, opened in attempts.items() if opened.done()), None)
            if winner:
                break
            failed = [task for task in attempts if task.done()]
            if len(failed) == len(attempts):
                failed[-1].result()  # Raises. A refusal is an answer, so it earns no backup.
            for task in failed:
                task.exception()
                del attempts[task]
            if not failed and not backup:
                backup = True
                begin()
        for task in [task for task in attempts if task is not winner]:
            del attempts[task]
            _abandon(task)
        yield attempts[winner].result()
        release.set()
        await winner
    finally:
        for task in attempts:
            if not task.done():
                _abandon(task)
