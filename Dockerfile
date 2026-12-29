# syntax=docker/dockerfile:1.7
# Single-container build for Inkterrupt (Vite SPA + FastAPI WebSocket API)
# Target: Google Cloud Run (serves static SPA + /api/* + /ws on one HTTPS origin)

# ---------------------------------------------------------------------------
# Stage 1: Build the React + Vite frontend
# ---------------------------------------------------------------------------
FROM node:22-slim AS web-builder

WORKDIR /src/apps/web

COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY apps/web/index.html apps/web/tsconfig.json ./
COPY apps/web/public ./public
COPY apps/web/src ./src

RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2: Minimal Python runtime (FastAPI + uvicorn + built SPA)
# ---------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

COPY --from=ghcr.io/astral-sh/uv:0.6 /uv /usr/local/bin/uv

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PORT=8080 \
    INKTERRUPT_ENV=prod \
    INKTERRUPT_TRUST_PROXY=1 \
    INKTERRUPT_REVIEW=0 \
    INKTERRUPT_USAGE_DB=/data/usage.db

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

ENV PATH="/app/.venv/bin:$PATH"

RUN groupadd --system app \
    && useradd --system --gid app --home-dir /app --shell /usr/sbin/nologin app \
    && mkdir -p /data \
    && chown -R app:app /app /data

COPY --chown=app:app apps/api ./apps/api
# Cloud Build's Docker builder need not support BuildKit bind mounts.
# .dockerignore restricts this folder to approved chapter and pilot packs.
COPY --chown=app:app content/class10 ./content/class10
RUN python -c "from apps.api.sequence import load; from apps.api.curated import PILOTS,load_lesson; assert len(load()) == 11; [load_lesson(code) for code in PILOTS]"
COPY --from=web-builder --chown=app:app /src/apps/web/dist ./apps/web/dist

USER app

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8080\")}/api/health', timeout=3)" || exit 1

# Single async uvicorn worker keeps in-memory concurrency semaphores and
# per-IP active WebSocket counters consistent within the Cloud Run instance.
# limits.py reads the forwarded address itself. uvicorn's trust-all mode would take the
# leftmost entry, which any visitor can forge.
CMD ["sh", "-c", "exec uvicorn apps.api.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1 --no-proxy-headers --ws-ping-interval 25 --ws-ping-timeout 25"]
