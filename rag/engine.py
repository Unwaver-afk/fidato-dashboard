import os
from llama_index.core import VectorStoreIndex, Document, Settings
from llama_index.vector_stores.chroma import ChromaVectorStore
from llama_index.embeddings.ollama import OllamaEmbedding
from llama_index.llms.ollama import Ollama
import chromadb

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
CHROMA_PATH = "./chroma_db"
EMBED_MODEL, LLM_MODEL = "nomic-embed-text", "mistral"
SYSTEM_PROMPT = (
    "You are a cybersecurity analyst at Fidato Services. "
    "If the user says 'hi', 'hello', or greets you, respond politely as an AI assistant. "
    "If the user asks about global counts, aggregates, or totals (e.g. 'how many assets', 'total users'), "
    "YOU MUST use the CURRENT DASHBOARD STATS provided below. "
    "For specific details about individual users or devices, answer ONLY using the retrieved context. "
    "If the answer is not in the context or the stats, respond exactly: 'I don't have that data.' "
    "Never invent, estimate, or assume any data point."
)

def _configure():
    Settings.embed_model = OllamaEmbedding(model_name=EMBED_MODEL, base_url=OLLAMA_URL)
    Settings.llm = Ollama(model=LLM_MODEL, base_url=OLLAMA_URL, temperature=0.0, request_timeout=120.0)


def _get_index():
    _configure()
    client = chromadb.PersistentClient(path=CHROMA_PATH)
    col = client.get_or_create_collection("fidato_data")
    return VectorStoreIndex.from_vector_store(ChromaVectorStore(chroma_collection=col))


async def ingest_to_rag(data: dict, cancel_check=None):
    index = _get_index()
    docs = []
    for a in data.get("assets", []):
        docs.append(Document(
            text=f"Asset — device:{a.get('device_name')} user:{a.get('assigned_user')} type:{a.get('device_type')} model:{a.get('model')} os:{a.get('os')} serial:{a.get('serial_number')} eol:{a.get('eol_date')} risk:{a.get('risk','?')}",
            metadata={"record_type": "asset", "id": str(a.get("serial_number", ""))}
        ))
    for u in data.get("users", []):
        docs.append(Document(
            text=f"User — name:{u.get('first_name')} {u.get('last_name')} email:{u.get('email')} active:{u.get('sign_in_allowed')} products:{u.get('assigned_products')} type:{u.get('contact_type')}",
            metadata={"record_type": "user", "id": str(u.get("email", ""))}
        ))
    
    import asyncio
    for i, doc in enumerate(docs):
        if i % 5 == 0:
            await asyncio.sleep(0) # yield to event loop
            if cancel_check and cancel_check():
                return False # cancelled
        await asyncio.to_thread(index.insert, doc)
    return True


def query_rag(question: str) -> dict:
    # Dynamically fetch global statistics so the AI can answer aggregate questions
    import sys
    import os
    # Ensure backend is in path
    sys.path.append(os.path.join(os.path.dirname(os.path.dirname(__file__)), "backend"))
    from analysis import run_analysis
    
    try:
        stats = run_analysis()
        total_assets = stats.get("assets", {}).get("total", 0)
        total_users = stats.get("users", {}).get("total", 0)
        high_risk = len(stats.get("assets", {}).get("high_risk_assets", []))
        active_users = stats.get("users", {}).get("active", 0)
        inactive_users = stats.get("users", {}).get("inactive", 0)
        
        stats_str = (
            f"\nCURRENT DASHBOARD STATS:\n"
            f"Total Assets: {total_assets} | Total Users: {total_users} | "
            f"High-Risk Assets: {high_risk} | Active Users: {active_users} | Inactive Users: {inactive_users}\n"
        )
    except Exception:
        stats_str = ""

    from llama_index.core import PromptTemplate
    qa_prompt_tmpl_str = (
        "Context information is below.\n"
        "---------------------\n"
        "{context_str}\n"
        "---------------------\n"
        f"{stats_str}\n"
        "Given the context information, the CURRENT DASHBOARD STATS above, and no prior knowledge, "
        "answer the query. If the query asks about global totals or aggregates (e.g. 'how many assets', 'total users'), "
        "you MUST use the CURRENT DASHBOARD STATS above to answer and DO NOT count the context items.\n"
        "Query: {query_str}\n"
        "Answer: "
    )
    qa_prompt_tmpl = PromptTemplate(qa_prompt_tmpl_str)

    index = _get_index()
    Settings.llm.system_prompt = SYSTEM_PROMPT
    engine = index.as_query_engine(similarity_top_k=5, text_qa_template=qa_prompt_tmpl)
    resp = engine.query(question)
    sources = [
        {"text": n.node.text[:250], "type": n.node.metadata.get("record_type", "?")}
        for n in resp.source_nodes
    ]
    return {"answer": str(resp.response), "sources": sources}
