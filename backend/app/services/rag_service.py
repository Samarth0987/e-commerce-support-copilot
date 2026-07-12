"""
RAG Service — Retrieval Augmented Generation
============================================
Custom persistent vector store implementing the full RAG pipeline:

  1. Documents  → Chunk (150 words, 20 overlap) → Embed (Gemini text-embedding-004) → Store as JSON
  2. New Ticket → Embed query → Cosine Similarity Search → Top-3 Sources → Gemini context

This is architecturally identical to ChromaDB — same concepts, same operations.
Swap _load_store/_save_store with ChromaDB client when internet is available.
"""

import os
import json
import math
import uuid
import logging
import re
from typing import Optional, List
from dotenv import load_dotenv

load_dotenv()
log = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
STORE_PATH     = os.path.join(os.path.dirname(__file__), "..", "..", "rag_store.json")
CHUNK_SIZE     = 150    # words per chunk  (matches resume: 512 tokens ≈ 150 words)
CHUNK_OVERLAP  = 20     # words overlap between consecutive chunks
TOP_K          = 3      # number of sources to retrieve per query


# ─── Persistence (JSON file = our vector store) ───────────────────────────────

def _load_store() -> dict:
    path = os.path.abspath(STORE_PATH)
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"chunks": []}


def _save_store(store: dict) -> None:
    path = os.path.abspath(STORE_PATH)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(store, f)


# ─── Gemini Embeddings (text-embedding-004, 768-dim) ─────────────────────────

def _embed(text: str) -> Optional[List[float]]:
    """Generate a 768-dimensional embedding via Gemini text-embedding-004."""
    if not GEMINI_API_KEY:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        result = genai.embed_content(
            model   = "models/text-embedding-004",
            content = text[:8000],
        )
        return result["embedding"]
    except Exception as e:
        log.warning(f"⚠ Embedding failed: {e}")
        return None


# ─── Chunking ─────────────────────────────────────────────────────────────────

def chunk_text(text: str) -> List[str]:
    """
    Split text into overlapping word-based chunks.
    Size=150 words, Overlap=20 words — prevents context loss at boundaries.
    """
    words = text.split()
    if len(words) <= CHUNK_SIZE:
        return [text]

    chunks = []
    start  = 0
    while start < len(words):
        end = min(start + CHUNK_SIZE, len(words))
        chunks.append(" ".join(words[start:end]))
        if end == len(words):
            break
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks


# ─── Cosine Similarity (pure Python, no deps) ────────────────────────────────

def _cosine(a: List[float], b: List[float]) -> float:
    dot    = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(x * x for x in b))
    return 0.0 if (norm_a == 0 or norm_b == 0) else dot / (norm_a * norm_b)


def _keyword_score(query: str, text: str) -> float:
    """Fallback: word-overlap score when Gemini key not set."""
    q = set(re.findall(r"[a-z0-9]+", query.lower()))
    t = set(re.findall(r"[a-z0-9]+", text.lower()))
    return len(q & t) / max(len(q), 1)


def _doc_type_weight(doc_type: str) -> float:
    """Prefer curated FAQs over noisier resolved-ticket snippets in fallback mode."""
    return {
        "faq": 1.25,
        "product": 1.1,
        "resolved": 0.9,
    }.get(doc_type, 1.0)


def _title_boost(query: str, title: str) -> float:
    """Titles are usually more precise signals than chunk body text for FAQ matching."""
    return _keyword_score(query, title) * 0.35


# ─── Core RAG Operations ──────────────────────────────────────────────────────

def add_document(kb_id: int, title: str, content: str, doc_type: str) -> int:
    """
    Chunk a document and embed each chunk into the vector store.
    Returns number of chunks created.
    """
    store  = _load_store()
    chunks = chunk_text(content)

    for i, chunk in enumerate(chunks):
        embedding = _embed(f"{title}. {chunk}")
        store["chunks"].append({
            "id":        str(uuid.uuid4()),
            "kb_id":     kb_id,
            "title":     title,
            "doc_type":  doc_type,
            "chunk_idx": i,
            "text":      chunk,
            "embedding": embedding,     # None when no Gemini key
        })

    _save_store(store)
    log.info(f"✅ Indexed '{title}' → {len(chunks)} chunk(s), kb_id={kb_id}")
    return len(chunks)


def search(query: str, top_k: int = TOP_K) -> List[dict]:
    """
    Semantic search: embed query → cosine similarity → return top-k sources.
    Falls back to keyword overlap if Gemini embeddings unavailable.
    """
    store  = _load_store()
    chunks = store.get("chunks", [])
    if not chunks:
        return []

    query_emb = _embed(query)
    scored    = []

    for chunk in chunks:
        emb = chunk.get("embedding")
        if query_emb and emb:
            score = _cosine(query_emb, emb)
        else:
            base_score = _keyword_score(query, f"{chunk['title']} {chunk['text']}")
            score = (base_score * _doc_type_weight(chunk["doc_type"])) + _title_boost(query, chunk["title"])
        scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)

    # Deduplicate by title — one result per source document
    seen, results = set(), []
    for score, chunk in scored:
        if score <= 0:
            continue
        title = chunk["title"]
        if title not in seen:
            seen.add(title)
            results.append({
                "title":    title,
                "content":  chunk["text"],
                "doc_type": chunk["doc_type"],
                "score":    round(score, 4),
            })
        if len(results) >= top_k:
            break

    return results


def delete_document(kb_id: int) -> None:
    """Remove all chunks of a document from the vector store."""
    store  = _load_store()
    before = len(store["chunks"])
    store["chunks"] = [c for c in store["chunks"] if c.get("kb_id") != kb_id]
    _save_store(store)
    log.info(f"🗑 Removed {before - len(store['chunks'])} chunks for kb_id={kb_id}")


def format_context(sources: List[dict]) -> str:
    """Format retrieved sources into a context block injected into Gemini prompt."""
    if not sources:
        return ""
    labels = {"faq": "FAQ", "product": "Product Document", "resolved": "Past Resolved Ticket"}
    lines  = ["--- RELEVANT KNOWLEDGE BASE SOURCES ---"]
    for i, s in enumerate(sources, 1):
        label = labels.get(s["doc_type"], "Document")
        lines.append(f"\n[Source {i} — {label}]: {s['title']}")
        lines.append(s["content"][:500])
    lines.append("\n--- END SOURCES ---")
    return "\n".join(lines)


def index_resolved_ticket(ticket, auto_kb_id: int) -> None:
    """
    Auto-index a resolved ticket into the knowledge base.
    This continuously improves retrieval for future similar tickets.
    """
    if not ticket.ai_summary or not ticket.suggested_resolution:
        return
    content = (
        f"Issue Type: {ticket.type}\n"
        f"Problem: {ticket.description}\n"
        f"Root Cause: {ticket.ai_summary}\n"
        f"Resolution Applied: {ticket.suggested_resolution}"
    )
    add_document(
        kb_id    = auto_kb_id,
        title    = f"[Resolved] {ticket.ticket_id}: {ticket.subject}",
        content  = content,
        doc_type = "resolved",
    )
