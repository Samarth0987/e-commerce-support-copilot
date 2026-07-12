import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db import models, schemas
from ..utils.auth import get_current_user, require_agent
from ..services.ticket_service import create_ticket_with_ai, ticket_to_dict
from ..services.ai_service import suggest_agent_reply
from ..services.rag_service import search as rag_search, format_context, index_resolved_ticket

router = APIRouter(prefix="/api/tickets", tags=["tickets"])


# ─── Create Ticket ─────────────────────────────────────────────────────────────

@router.post("/")
def create_ticket(
    data: schemas.TicketCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = create_ticket_with_ai(
        db             = db,
        ticket_type    = data.type,
        subject        = data.subject,
        description    = data.description,
        payment_id     = data.payment_id,
        order_id       = data.order_id,
        refund_id      = data.refund_id,
        priority       = data.priority,
        user_id        = current_user.id,
        customer_name  = current_user.username,
        customer_email = current_user.email,
    )
    return ticket_to_dict(ticket)


# ─── List Tickets ──────────────────────────────────────────────────────────────

@router.get("/")
def list_tickets(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role in ("agent", "admin"):
        tickets = db.query(models.Ticket).order_by(models.Ticket.created_at.desc()).all()
    else:
        tickets = (
            db.query(models.Ticket)
            .filter(models.Ticket.created_by_id == current_user.id)
            .order_by(models.Ticket.created_at.desc())
            .all()
        )
    return [ticket_to_dict(t) for t in tickets]


# ─── Get Ticket ────────────────────────────────────────────────────────────────

@router.get("/{ticket_id}")
def get_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if current_user.role == "user" and ticket.created_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return ticket_to_dict(ticket)


# ─── Update Status (Agent only) ───────────────────────────────────────────────

@router.patch("/{ticket_id}")
def update_ticket_status(
    ticket_id: str,
    data: schemas.TicketUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_agent),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    ticket.status = data.status
    db.commit()
    db.refresh(ticket)

    # Auto-index resolved tickets into the knowledge base
    if data.status == "Resolved":
        # Use negative ID so it doesn't clash with real KB entries
        auto_kb_id = -(ticket.id)
        index_resolved_ticket(ticket, auto_kb_id)

    return ticket_to_dict(ticket)


# ─── Delete Ticket (Agent only) ───────────────────────────────────────────────

@router.delete("/{ticket_id}")
def delete_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_agent),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db.delete(ticket)
    db.commit()
    return {"message": "Ticket deleted"}


# ─── AI Reply Suggestion (Agent only) ─────────────────────────────────────────

@router.get("/{ticket_id}/suggest-reply")
def suggest_reply(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_agent),
):
    """
    Generate an AI reply draft using Gemini.
    Retrieves relevant knowledge base sources first (RAG) for a grounded reply.
    """
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # Re-run RAG to get context for the reply
    sources = rag_search(f"{ticket.type} issue: {ticket.description}")
    context = format_context(sources)

    reply = suggest_agent_reply(
        ticket_type = ticket.type,
        description = ticket.description,
        summary     = ticket.ai_summary     or "",
        resolution  = ticket.suggested_resolution or "",
        rag_context = context,
    )
    return {"suggested_reply": reply}


# ─── Send Message (Agent only) ────────────────────────────────────────────────

@router.post("/{ticket_id}/messages")
def send_message(
    ticket_id: str,
    data: schemas.MessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_agent),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if not data.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    msg = models.TicketMessage(
        ticket_fk = ticket.id,
        sender_id = current_user.id,
        message   = data.message.strip(),
    )
    db.add(msg)
    if ticket.status == "Open":
        ticket.status = "Pending"
    db.commit()
    db.refresh(msg)

    return {
        "id":              msg.id,
        "message":         msg.message,
        "sender_username": msg.sender.username,
        "sender_role":     msg.sender.role,
        "sent_at":         msg.sent_at.isoformat(),
    }


# ─── Get Messages ──────────────────────────────────────────────────────────────

@router.get("/{ticket_id}/messages")
def get_messages(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if current_user.role == "user" and ticket.created_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    msgs = (
        db.query(models.TicketMessage)
        .filter(models.TicketMessage.ticket_fk == ticket.id)
        .order_by(models.TicketMessage.sent_at)
        .all()
    )
    return [
        {
            "id":              m.id,
            "message":         m.message,
            "sender_username": m.sender.username,
            "sender_role":     m.sender.role,
            "sent_at":         m.sent_at.isoformat(),
        }
        for m in msgs
    ]
