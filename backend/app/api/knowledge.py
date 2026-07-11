from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db import models, schemas
from ..utils.auth import require_agent
from ..services.rag_service import add_document, delete_document

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])


@router.post("/", response_model=schemas.KnowledgeOut)
def add_knowledge(
    data: schemas.KnowledgeCreate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_agent),
):
    """Add a FAQ or product document to the knowledge base."""
    if not data.title.strip() or not data.content.strip():
        raise HTTPException(status_code=400, detail="Title and content are required")
    if data.doc_type not in ("faq", "product"):
        raise HTTPException(status_code=400, detail="doc_type must be 'faq' or 'product'")

    # Save metadata to DB first (to get the ID)
    entry = models.KnowledgeBase(
        title    = data.title.strip(),
        content  = data.content.strip(),
        doc_type = data.doc_type,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Index into vector store using DB id as reference
    chunk_count = add_document(
        kb_id    = entry.id,
        title    = entry.title,
        content  = entry.content,
        doc_type = entry.doc_type,
    )
    entry.chunk_count = chunk_count
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/", response_model=list[schemas.KnowledgeOut])
def list_knowledge(
    db: Session = Depends(get_db),
    _: models.User = Depends(require_agent),
):
    """List all knowledge base entries (FAQs, product docs, resolved tickets)."""
    return (
        db.query(models.KnowledgeBase)
        .order_by(models.KnowledgeBase.created_at.desc())
        .all()
    )


@router.delete("/{kb_id}")
def delete_knowledge(
    kb_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_agent),
):
    """Delete a knowledge base entry and its vector store chunks."""
    entry = db.query(models.KnowledgeBase).filter(models.KnowledgeBase.id == kb_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Not found")

    delete_document(kb_id)   # remove from vector store
    db.delete(entry)
    db.commit()
    return {"message": f"Deleted '{entry.title}'"}
