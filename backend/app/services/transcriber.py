from faster_whisper import WhisperModel
import io
from typing import Union


class Transcriber:
    def __init__(self, model_size: str = "base", device: str = "cpu", compute_type: str = "int8"):
        self.model = WhisperModel(model_size, device=device, compute_type=compute_type)

    def transcribe(self, audio_source: Union[str, io.BytesIO]) -> str:
        """Transcribes audio to text. Accepts a file path (str) or in-memory BytesIO."""
        segments, info = self.model.transcribe(audio_source, beam_size=5)

        transcript = ""
        for segment in segments:
            transcript += segment.text + " "

        return transcript.strip()
