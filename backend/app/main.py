from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import router as api_router
from app.services.transcriber import Transcriber
from app.services.llm import LLMService
from app.services.vector_store import VectorStoreManager
from pydub import AudioSegment
import io

app = FastAPI(title="Voice Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


@app.get("/health")
async def health_check():
    """Health check endpoint for Docker healthcheck."""
    return {"status": "healthy", "service": "voice-agent"}


# Initialize services
transcriber = Transcriber()
llm_service = LLMService()
vector_store = VectorStoreManager()


def convert_webm_to_wav(audio_bytes: bytes) -> io.BytesIO:
    """Convert WebM audio bytes to WAV in-memory."""
    webm_buffer = io.BytesIO(audio_bytes)
    audio = AudioSegment.from_file(webm_buffer, format="webm")
    wav_buffer = io.BytesIO()
    audio.export(wav_buffer, format="wav")
    wav_buffer.seek(0)
    return wav_buffer


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket connected")

    try:
        while True:
            audio_data = await websocket.receive_bytes()
            print(f"Received audio: {len(audio_data)} bytes")

            # Send processing status
            await websocket.send_json({"type": "status", "data": "Processing audio..."})

            # 1. Convert WebM → WAV in-memory
            try:
                wav_buffer = convert_webm_to_wav(audio_data)
            except Exception as e:
                print(f"Audio conversion error: {e}")
                await websocket.send_json({"type": "error", "data": "Failed to process audio."})
                continue

            # 2. Transcribe
            try:
                transcript = transcriber.transcribe(wav_buffer)
            except Exception as e:
                print(f"Transcription error: {e}")
                await websocket.send_json({"type": "error", "data": "Failed to transcribe audio."})
                continue

            if not transcript:
                await websocket.send_json({"type": "error", "data": "No speech detected."})
                continue

            await websocket.send_json({"type": "transcript", "data": transcript})
            print(f"Transcript: {transcript}")

            # 3. RAG Retrieval
            await websocket.send_json({"type": "status", "data": "Thinking..."})
            try:
                context_docs = vector_store.search(transcript, k=3)
                context_text = "\n\n".join([
                    f"Source: {doc.metadata.get('source', 'Unknown')}\nContent: {doc.page_content}"
                    for doc in context_docs
                ])
            except Exception as e:
                print(f"Retrieval error: {e}")
                context_text = ""

            # 4. LLM Response
            try:
                response_text = llm_service.generate_response(query=transcript, context=context_text)
            except Exception as e:
                print(f"LLM error: {e}")
                response_text = "I'm sorry, I encountered an error generating a response."

            # Send text response — frontend handles TTS via browser SpeechSynthesis
            await websocket.send_json({"type": "response", "data": response_text})
            print(f"Response: {response_text}")

    except WebSocketDisconnect:
        print("WebSocket disconnected")
    except Exception as e:
        print(f"Critical WebSocket Error: {e}")
        try:
            await websocket.close()
        except Exception:
            pass
