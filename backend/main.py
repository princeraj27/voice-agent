from dotenv import load_dotenv
load_dotenv()  # Load .env before any imports that use os.getenv

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8001, reload=True)
