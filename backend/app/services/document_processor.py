import os
from langchain_community.document_loaders import PyPDFLoader, Docx2txtLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

class DocumentProcessor:
    def __init__(self, chunk_size=1000, chunk_overlap=100):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )

    def load_document(self, file_path: str):
        """Loads a document based on its extension."""
        ext = os.path.splitext(file_path)[1].lower()
        if ext == ".pdf":
            loader = PyPDFLoader(file_path)
        elif ext == ".docx":
            loader = Docx2txtLoader(file_path)
        elif ext == ".txt":
            loader = TextLoader(file_path)
        else:
            raise ValueError(f"Unsupported file type: {ext}")
        
        return loader.load()

    def process_document(self, file_path: str):
        """Loads and splits the document into chunks with metadata."""
        docs = self.load_document(file_path)
        chunks = self.text_splitter.split_documents(docs)
        
        # Ensure metadata is populated
        for chunk in chunks:
            if "source" not in chunk.metadata:
                chunk.metadata["source"] = os.path.basename(file_path)
        
        return chunks
