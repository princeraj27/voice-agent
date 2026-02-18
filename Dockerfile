# ========================================
# Stage 1: Build Next.js Frontend
# ========================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy dependency files for better caching
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --prefer-offline --no-audit

# Copy source and build
COPY frontend/ ./
ENV NEXT_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_WS_URL=""
RUN npm run build


# ========================================
# Stage 2: Final Image (Python + Node + ffmpeg)
# ========================================
FROM python:3.12-slim

# Install system dependencies in a single layer
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ffmpeg \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# --- Python Backend ---
# Install Python dependencies with cache mount for faster rebuilds
COPY backend/requirements.txt ./backend/
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --no-cache-dir -r backend/requirements.txt

# Pre-download models at build time for faster container startup
RUN --mount=type=cache,target=/root/.cache/huggingface \
    python -c "\
from faster_whisper import WhisperModel; \
WhisperModel('base', device='cpu', compute_type='int8'); \
print('Whisper model cached')"

RUN --mount=type=cache,target=/root/.cache/huggingface \
    python -c "\
from sentence_transformers import SentenceTransformer; \
SentenceTransformer('all-MiniLM-L6-v2'); \
print('Embedding model cached')"

# Copy backend code (after dependencies for better caching)
COPY backend/ ./backend/

# --- Next.js Frontend (standalone) ---
COPY --from=frontend-builder /app/frontend/.next/standalone ./frontend/
COPY --from=frontend-builder /app/frontend/.next/static ./frontend/.next/static
COPY --from=frontend-builder /app/frontend/public ./frontend/public

# --- Startup script ---
COPY start.sh ./
RUN chmod +x start.sh

# Create data directories
RUN mkdir -p /app/backend/data/uploads \
             /app/backend/embeddings \
             /app/backend/static/audio

# Create non-root user for security
RUN useradd -m -u 1000 appuser && \
    chown -R appuser:appuser /app
USER appuser

# Expose ports: 3000 (frontend) + 8001 (backend)
EXPOSE 3000 8001

# Environment defaults (override at deploy time)
ENV LLM_PROVIDER=groq \
    LLM_MODEL=llama-3.3-70b-versatile \
    WHISPER_MODEL_SIZE=base \
    EMBEDDING_MODEL=all-MiniLM-L6-v2 \
    BACKEND_HOST=0.0.0.0 \
    BACKEND_PORT=8001 \
    PYTHONUNBUFFERED=1

CMD ["./start.sh"]
