import os
from dotenv import load_dotenv
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

# Load .env before any os.getenv calls
load_dotenv()


class LLMService:
    def __init__(
        self,
        provider: str | None = None,
        model_name: str | None = None,
    ):
        self.provider = provider or os.getenv("LLM_PROVIDER", "ollama")
        self.model_name = model_name or os.getenv("LLM_MODEL", "llama3")
        self.llm = self._initialize_llm()
        self.history: list[tuple[str, str]] = []

    def _initialize_llm(self):
        if self.provider == "groq":
            from langchain_groq import ChatGroq

            api_key = os.getenv("GROQ_API_KEY")
            if not api_key:
                print("Warning: GROQ_API_KEY not found in environment.")
                return None
            print(f"Using Groq LLM: {self.model_name}")
            return ChatGroq(
                temperature=0,
                groq_api_key=api_key,
                model_name=self.model_name,
            )
        else:
            from langchain_community.llms import Ollama

            print(f"Using Ollama LLM: {self.model_name}")
            return Ollama(model=self.model_name)

    def generate_response(self, query: str, context: str) -> str:
        """Generates a response using RAG prompt."""
        if not self.llm:
            return "Error: LLM not initialized properly."

        template = """You are an intelligent Voice Assistant. 
        Answer the user's question based ONLY on the following context. 
        If the answer is not in the context, say "I don't have that information in my knowledge base."
        
        Context:
        {context}
        
        Chat History:
        {history}
        
        User Question: {question}
        
        Answer (keep it concise and conversational):"""

        prompt = ChatPromptTemplate.from_template(template)
        chain = prompt | self.llm | StrOutputParser()

        # Limit history to last 3 turns (6 entries)
        history_text = "\n".join(
            [f"{role}: {msg}" for role, msg in self.history[-6:]]
        )

        response = chain.invoke({
            "context": context,
            "history": history_text,
            "question": query,
        })

        self.history.append(("User", query))
        self.history.append(("AI", response))

        return response
