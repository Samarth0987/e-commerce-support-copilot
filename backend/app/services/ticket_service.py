"""
Ticket Service
==============
Business logic for ticket creation:
  1. RAG retrieval  → find relevant FAQs / product docs / resolved tickets
  2. AI investigation → Gemini analyses ticket with retrieved context
  3. Persist ticket  → save to DB with AI results + sources used
  4. Similar tickets → find tickets of same type for agent reference
"""

import json
from typing import Optional, List
from sqlalchemy.orm import Session

from .ai_service    import investigate_ticket, suggest_agent_reply
from .rag_service   import search as rag_search, format_context
from ..db           import models


def generate_ticket_id(db: Session) -> str:
    count = db.query(models.Ticket).count()
    return f"T{str(count + 1).zfill(3)}"


def find_similar_tickets(db: Session, ticket_type: str, exclude_id: int) -> List[str]:
    rows = (
        db.query(models.Ticket)
        .filter(models.Ticket.type == ticket_type, models.Ticket.id != exclude_id)
        .order_by(models.Ticket.created_at.desc())
        .limit(3)
        .all()
    )
    return [t.ticket_id for t in rows]


def create_ticket_with_ai(
    db:             Session,
    ticket_type:    str,
    subject:        str,
    description:    str,
    payment_id:     Optional[str],
    order_id:       Optional[str],
    refund_id:      Optional[str],
    priority:       str,
    user_id:        int,
    customer_name:  str,
    customer_email: str,
) -> models.Ticket:

    # ── Step 1: RAG — retrieve relevant knowledge base sources ────────────────
    query   = f"{ticket_type} issue: {description}"
    sources = rag_search(query)
    context = format_context(sources)

    # ── Step 2: AI investigation with grounded context ────────────────────────
    result = investigate_ticket(
        ticket_type = ticket_type,
        description = description,
        payment_id  = payment_id,
        order_id    = order_id,
        refund_id   = refund_id,
        rag_context = context,
    )

    final_priority = result.get("priority", priority) if result.get("ai_powered") else priority

    # ── Step 3: Persist ───────────────────────────────────────────────────────
    ticket_id = generate_ticket_id(db)

    ticket = models.Ticket(
        ticket_id            = ticket_id,
        type                 = ticket_type,
        status               = "Open",
        priority             = final_priority,
        subject              = subject,
        description          = description,
        customer_name        = customer_name,
        customer_email       = customer_email,
        payment_id           = payment_id,
        order_id             = order_id,
        refund_id            = refund_id,
        ai_findings          = json.dumps(result["findings"]),
        ai_summary           = result["summary"],
        suggested_resolution = result["resolution"],
        sources_used         = json.dumps([
            {"title": s["title"], "doc_type": s["doc_type"]} for s in sources
        ]),
        created_by_id        = user_id,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    # ── Step 4: Similar tickets ───────────────────────────────────────────────
    similar = find_similar_tickets(db, ticket_type, ticket.id)
    ticket.similar_ticket_ids = ",".join(similar)
    db.commit()
    db.refresh(ticket)

    return ticket


def ticket_to_dict(ticket: models.Ticket) -> dict:
    similar_ids = []
    if ticket.similar_ticket_ids:
        similar_ids = [s for s in ticket.similar_ticket_ids.split(",") if s]

    sources_used = []
    if ticket.sources_used:
        try:
            sources_used = json.loads(ticket.sources_used)
        except Exception:
            pass

    return {
        "id":                   ticket.id,
        "ticket_id":            ticket.ticket_id,
        "type":                 ticket.type,
        "status":               ticket.status,
        "priority":             ticket.priority,
        "subject":              ticket.subject,
        "description":          ticket.description,
        "customer_name":        ticket.customer_name,
        "customer_email":       ticket.customer_email,
        "payment_id":           ticket.payment_id,
        "order_id":             ticket.order_id,
        "refund_id":            ticket.refund_id,
        "ai_findings":          json.loads(ticket.ai_findings) if ticket.ai_findings else None,
        "ai_summary":           ticket.ai_summary,
        "suggested_resolution": ticket.suggested_resolution,
        "sources_used":         sources_used,
        "similar_ticket_ids":   similar_ids,
        "created_by": {
            "id":       ticket.created_by.id,
            "username": ticket.created_by.username,
            "email":    ticket.created_by.email,
            "role":     ticket.created_by.role,
        },
        "messages": [
            {
                "id":              m.id,
                "message":         m.message,
                "sender_username": m.sender.username,
                "sender_role":     m.sender.role,
                "sent_at":         m.sent_at.isoformat(),
            }
            for m in ticket.messages
        ],
        "created_at": ticket.created_at.isoformat(),
        "updated_at": ticket.updated_at.isoformat(),
    }
