#!/bin/bash
set -e

echo "🧹 Cleaning up Docker resources..."

# Stop and remove containers
docker compose down -v 2>/dev/null || true

# Remove dangling images
docker image prune -f

echo "✅ Cleanup complete!"
echo ""
echo "To rebuild and start:"
echo "  docker compose up --build"
