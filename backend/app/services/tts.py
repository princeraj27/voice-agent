import pyttsx3
import os
import uuid

class TTSService:
    def __init__(self, output_dir="static/audio"):
        self.engine = pyttsx3.init()
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)
        # Set property for slower rate
        self.engine.setProperty('rate', 150)

    def text_to_speech(self, text: str):
        """Converts text to speech and saves to file."""
        filename = f"{uuid.uuid4()}.mp3"
        filepath = os.path.join(self.output_dir, filename)
        
        # pyttsx3 save_to_file is blocking, but fast enough for short text
        self.engine.save_to_file(text, filepath)
        self.engine.runAndWait()
        
        return filepath
