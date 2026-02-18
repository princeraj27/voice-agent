#!/bin/bash
set -e

echo "🚀 Starting Voice Agent..."

# Set frontend env vars at runtime so they point to the same host
export HOSTNAME="0.0.0.0"

# Start backend (FastAPI)
echo "📡 Starting backend on port ${BACKEND_PORT:-8001}..."
cd /app/backend
python -m uvicorn app.main:app \
  --host 0.0.0.0 \
  --port "${BACKEND_PORT:-8001}" &

BACKEND_PID=$!

# Start frontend (Next.js standalone)
echo "🌐 Starting frontend on port 3000..."
cd /app/frontend
PORT=3000 node server.js &

FRONTEND_PID=$!

echo "✅ Voice Agent is running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:${BACKEND_PORT:-8001}"

# Wait for either process to exit
wait -n $BACKEND_PID $FRONTEND_PID

# If one exits, kill the other
echo "⚠️  A process exited. Shutting down..."
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
exit 1
