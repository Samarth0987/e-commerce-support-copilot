from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from ..db.database import get_db
from ..db import models
from ..utils.auth import require_agent

router = APIRouter(prefix="/api/analytics", tags=["analytics"])

TYPE_COLORS = {
    "Payment":   "#3498db",
    "Refund":    "#9b59b6",
    "Order":     "#e67e22",
    "Technical": "#27ae60",
    "Account":   "#e74c3c",
}


@router.get("/")
def get_analytics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_agent)
):
    total     = db.query(models.Ticket).count()
    open_c    = db.query(models.Ticket).filter(models.Ticket.status == "Open").count()
    resolved  = db.query(models.Ticket).filter(models.Ticket.status == "Resolved").count()
    pending   = db.query(models.Ticket).filter(models.Ticket.status == "Pending").count()
    escalated = db.query(models.Ticket).filter(models.Ticket.status == "Escalated").count()

    # By type
    rows = (
        db.query(models.Ticket.type, func.count(models.Ticket.id))
        .group_by(models.Ticket.type)
        .all()
    )
    by_type = [
        {"type": r[0], "count": r[1], "color": TYPE_COLORS.get(r[0], "#888")}
        for r in rows
    ]

    # Last 7 days daily breakdown
    daily = []
    for i in range(6, -1, -1):
        day       = datetime.utcnow() - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end   = day_start + timedelta(days=1)

        created  = db.query(models.Ticket).filter(
            models.Ticket.created_at >= day_start,
            models.Ticket.created_at < day_end
        ).count()
        res_count = db.query(models.Ticket).filter(
            models.Ticket.created_at >= day_start,
            models.Ticket.created_at < day_end,
            models.Ticket.status == "Resolved"
        ).count()
        daily.append({
            "day":      day.strftime("%a"),
            "tickets":  created,
            "resolved": res_count,
        })

    # Recent resolved tickets
    recent = (
        db.query(models.Ticket)
        .filter(models.Ticket.status == "Resolved")
        .order_by(models.Ticket.updated_at.desc())
        .limit(5)
        .all()
    )
    recent_list = [
        {
            "ticket_id":            t.ticket_id,
            "type":                 t.type,
            "subject":              t.subject,
            "suggested_resolution": t.suggested_resolution,
            "customer_name":        t.customer_name,
        }
        for t in recent
    ]

    return {
        "overview": {
            "total":     total,
            "open":      open_c,
            "resolved":  resolved,
            "pending":   pending,
            "escalated": escalated,
        },
        "by_type": by_type,
        "daily":   daily,
        "recent_resolved": recent_list,
    }
