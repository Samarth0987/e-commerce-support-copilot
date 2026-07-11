from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class User(Base):
    __tablename__ = "users"

    id              = Column(Integer, primary_key=True, index=True)
    username        = Column(String,  unique=True, index=True, nullable=False)
    email           = Column(String,  unique=True, index=True, nullable=False)
    hashed_password = Column(String,  nullable=False)
    role            = Column(String,  default="user")       # "user" | "agent"
    created_at      = Column(DateTime, default=datetime.utcnow)

    tickets  = relationship("Ticket",        back_populates="created_by")
    messages = relationship("TicketMessage", back_populates="sender")


class Ticket(Base):
    __tablename__ = "tickets"

    id                   = Column(Integer, primary_key=True, index=True)
    ticket_id            = Column(String, unique=True, index=True)   # T001, T002 …
    type                 = Column(String, nullable=False)            # Payment | Refund | Order | Technical | Account
    status               = Column(String, default="Open")            # Open | Pending | Resolved | Escalated | Rejected
    priority             = Column(String, default="Medium")          # Low | Medium | High

    subject              = Column(String, nullable=False)
    description          = Column(Text,   nullable=False)

    customer_name        = Column(String, nullable=True)
    customer_email       = Column(String, nullable=True)

    # Type-specific IDs
    payment_id           = Column(String, nullable=True)
    order_id             = Column(String, nullable=True)
    refund_id            = Column(String, nullable=True)

    # AI investigation output
    ai_findings          = Column(Text,   nullable=True)   # JSON
    ai_summary           = Column(Text,   nullable=True)
    suggested_resolution = Column(String, nullable=True)
    sources_used         = Column(Text,   nullable=True)   # JSON list of {title, doc_type}
    similar_ticket_ids   = Column(String, nullable=True)   # comma-separated

    created_by_id        = Column(Integer, ForeignKey("users.id"))
    created_by           = relationship("User", back_populates="tickets")
    messages             = relationship("TicketMessage", back_populates="ticket",
                                        order_by="TicketMessage.sent_at")

    created_at           = Column(DateTime, default=datetime.utcnow)
    updated_at           = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TicketMessage(Base):
    """A message/reply sent from an agent to the customer on a ticket."""
    __tablename__ = "ticket_messages"

    id        = Column(Integer, primary_key=True, index=True)
    ticket_fk = Column(Integer, ForeignKey("tickets.id"))
    sender_id = Column(Integer, ForeignKey("users.id"))
    message   = Column(Text,    nullable=False)
    sent_at   = Column(DateTime, default=datetime.utcnow)

    ticket = relationship("Ticket",        back_populates="messages")
    sender = relationship("User",          back_populates="messages")


class KnowledgeBase(Base):
    """
    Stores FAQs, product policy documents, and auto-indexed resolved tickets.
    Embeddings live in rag_store.json (vector store). This table holds metadata.
    """
    __tablename__ = "knowledge_base"

    id          = Column(Integer, primary_key=True, index=True)
    title       = Column(String,  nullable=False)
    content     = Column(Text,    nullable=False)
    doc_type    = Column(String,  default="faq")   # faq | product | resolved
    chunk_count = Column(Integer, default=0)        # number of chunks in vector store
    created_at  = Column(DateTime, default=datetime.utcnow)
