from pydantic import BaseModel
from typing import Optional, Any, List
from datetime import datetime


# ─── Auth ─────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id:       int
    username: str
    email:    str
    role:     str
    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user:         UserOut


# ─── Tickets ──────────────────────────────────────────────────────────────────

class TicketCreate(BaseModel):
    type:        str
    subject:     str
    description: str
    priority:    str = "Medium"
    payment_id:  Optional[str] = None
    order_id:    Optional[str] = None
    refund_id:   Optional[str] = None


class TicketUpdate(BaseModel):
    status: str


# ─── Messages ─────────────────────────────────────────────────────────────────

class MessageCreate(BaseModel):
    message: str


class MessageOut(BaseModel):
    id:              int
    message:         str
    sender_username: str
    sender_role:     str
    sent_at:         datetime
    model_config = {"from_attributes": True}


# ─── Knowledge Base ───────────────────────────────────────────────────────────

class KnowledgeCreate(BaseModel):
    title:    str
    content:  str
    doc_type: str = "faq"    # faq | product


class KnowledgeOut(BaseModel):
    id:          int
    title:       str
    content:     str
    doc_type:    str
    chunk_count: int
    created_at:  datetime
    model_config = {"from_attributes": True}


# ─── Analytics ────────────────────────────────────────────────────────────────

class AnalyticsOut(BaseModel):
    overview: dict
    by_type:  List[dict]
    daily:    List[dict]
