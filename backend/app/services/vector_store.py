import os
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from rank_bm25 import BM25Okapi

class VectorStoreManager:
    def __init__(self, index_path="embeddings/faiss_index"):
        self.index_path = index_path
        self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        self.vector_store = None
        self.documents: list[Document] = []
        self.load_index()

    def create_index(self, documents: list[Document]):
        """Creates a new FAISS index from documents."""
        if not documents:
            return
        self.vector_store = FAISS.from_documents(documents, self.embeddings)
        self.documents = documents
        self.save_index()

    def update_index(self, documents: list[Document]):
        """Adds new documents to the existing index."""
        if self.vector_store:
            self.vector_store.add_documents(documents)
            self.documents.extend(documents)
        else:
            self.create_index(documents)
            return
        self.save_index()

    def save_index(self):
        """Saves the FAISS index to disk."""
        if self.vector_store:
            self.vector_store.save_local(self.index_path)

    def load_index(self):
        """Loads the FAISS index from disk if it exists."""
        if os.path.exists(self.index_path):
            try:
                self.vector_store = FAISS.load_local(
                    self.index_path, self.embeddings, allow_dangerous_deserialization=True
                )
            except Exception as e:
                print(f"Error loading FAISS index: {e}")
                self.vector_store = None

    def search(self, query: str, k: int = 4) -> list[Document]:
        """Hybrid search: combines FAISS semantic search with BM25 keyword search."""
        if not self.vector_store:
            return []

        # 1. Vector (semantic) search
        vector_results = self.vector_store.similarity_search(query, k=k)

        # 2. BM25 keyword search (only if docs are in memory)
        if self.documents:
            tokenized_corpus = [doc.page_content.lower().split() for doc in self.documents]
            bm25 = BM25Okapi(tokenized_corpus)
            tokenized_query = query.lower().split()
            bm25_scores = bm25.get_scores(tokenized_query)

            # Get top-k BM25 results
            top_indices = sorted(range(len(bm25_scores)), key=lambda i: bm25_scores[i], reverse=True)[:k]
            bm25_results = [self.documents[i] for i in top_indices if bm25_scores[i] > 0]
        else:
            bm25_results = []

        # 3. Merge and deduplicate (vector results weighted higher)
        seen_content = set()
        merged = []
        for doc in vector_results + bm25_results:
            content_hash = hash(doc.page_content[:200])
            if content_hash not in seen_content:
                seen_content.add(content_hash)
                merged.append(doc)
            if len(merged) >= k:
                break

        return merged
