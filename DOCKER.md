# Voice Agent - Docker Setup

## Quick Start

### Production Build
```bash
# Build and run the complete application
docker compose up --build

# Or run in detached mode
docker compose up -d --build
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001

### Development Mode
```bash
# Run with hot reload enabled
docker compose -f docker-compose.dev.yml up --build
```

## Environment Variables

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_api_key_here
LLM_PROVIDER=groq
LLM_MODEL=llama-3.3-70b-versatile
```

## Docker Commands

```bash
# Build only
docker compose build

# View logs
docker compose logs -f

# Stop services
docker compose down

# Remove volumes (clean slate)
docker compose down -v

# Rebuild without cache
docker compose build --no-cache
```

## Architecture

- **Multi-stage build**: Frontend built separately for optimal layer caching
- **Cache mounts**: Faster rebuilds using Docker BuildKit cache
- **Security**: Non-root user in production image
- **Volumes**: Persistent data storage for uploads and embeddings

## Optimization Features

- BuildKit cache mounts for apt, pip, and npm
- Layer ordering optimized for dependency caching
- Pre-downloaded ML models at build time
- Minimal final image size with alpine and slim bases
- Health checks for container monitoring
