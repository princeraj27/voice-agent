from fastapi import APIRouter, UploadFile, File, HTTPException
import shutil
import os
from app.services.document_processor import DocumentProcessor
from app.services.vector_store import VectorStoreManager
from pydantic import BaseModel

router = APIRouter()
UPLOAD_DIR = "data/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

doc_processor = DocumentProcessor()
vector_store_manager = VectorStoreManager()

class QueryRequest(BaseModel):
    query: str

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Uploads a document and processes it."""
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        chunks = doc_processor.process_document(file_path)
        vector_store_manager.update_index(chunks)
        return {"message": f"Successfully processed {file.filename}", "chunks": len(chunks)}
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/documents")
async def list_documents():
    """Lists uploaded documents."""
    try:
        files = os.listdir(UPLOAD_DIR)
        return {"documents": files}
    except Exception as e:
         raise HTTPException(status_code=500, detail=str(e))

@router.delete("/documents/{filename}")
async def delete_document(filename: str):
    """Deletes a document (Note: In this simple file-based FAISS setup, 
    deleting from index is complex unless we rebuild. 
    For now, we just delete the file. Rebuild logic would go here.)"""
    file_path = os.path.join(UPLOAD_DIR, filename)
    if os.path.exists(file_path):
        os.remove(file_path)
        return {"message": f"Deleted {filename}. (Note: consistency requires index rebuild)"}
    raise HTTPException(status_code=404, detail="File not found")
