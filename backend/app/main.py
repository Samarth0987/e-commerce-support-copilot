from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .db.database import engine, SessionLocal
from .db import models
from .utils.auth import hash_password
from .api import auth, tickets, analytics, knowledge
from .services.rag_service import add_document

# Create all DB tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="E-Commerce Support Resolution Copilot", version="2.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(analytics.router)
app.include_router(knowledge.router)


@app.get("/")
def root():
    return {"message": "E-Commerce Support Copilot API v2 — RAG Powered"}


# ─── Default users ────────────────────────────────────────────────────────────

def seed_users():
    db = SessionLocal()
    try:
        defaults = [
            {"username": "agent", "email": "agent@company.com",  "password": "agent123", "role": "agent"},
            {"username": "admin", "email": "admin@company.com",  "password": "admin123", "role": "admin"},
            {"username": "user",  "email": "user@example.com",   "password": "user123",  "role": "user"},
        ]
        for u in defaults:
            if not db.query(models.User).filter(models.User.username == u["username"]).first():
                db.add(models.User(
                    username        = u["username"],
                    email           = u["email"],
                    hashed_password = hash_password(u["password"]),
                    role            = u["role"],
                ))
        db.commit()
    finally:
        db.close()


# ─── Default Knowledge Base (FAQs + Product Policies) ────────────────────────

DEFAULT_FAQS = [
    {
        "title":    "Refund Policy",
        "doc_type": "product",
        "content":  (
            "Refunds are processed within 5-7 business days after the return is received and verified. "
            "For prepaid orders, the refund is credited back to the original payment method. "
            "For COD orders, refunds are processed via bank transfer within 7-10 business days. "
            "If the refund is not received after 10 business days, the customer should contact support with the order ID and refund ID. "
            "Refunds for damaged or incorrect items are processed within 48 hours of raising the complaint."
        ),
    },
    {
        "title":    "Payment Failure — Money Deducted but Order Not Created",
        "doc_type": "faq",
        "content":  (
            "If a customer's payment was deducted but the order was not created, the issue is typically caused by "
            "a network timeout between the payment gateway and the order service. "
            "Resolution steps: (1) Check the payment ID in the payment gateway dashboard. "
            "(2) If payment is marked SUCCESS, manually create the order in the order management system. "
            "(3) If payment is marked FAILED, the amount will auto-refund within 3-5 business days. "
            "The customer should not attempt to pay again until the original transaction is confirmed failed."
        ),
    },
    {
        "title":    "Wrong Item Delivered — Return and Re-ship Process",
        "doc_type": "faq",
        "content":  (
            "If a customer receives a wrong item, the support agent should: "
            "(1) Verify the order ID and confirm what was ordered vs what was delivered. "
            "(2) Raise a return pickup request — the courier will collect within 2-3 business days. "
            "(3) Dispatch the correct item immediately after pickup confirmation. "
            "(4) If the correct item is out of stock, process a full refund within 48 hours. "
            "Warehouse errors are logged and escalated to the operations team for process improvement."
        ),
    },
    {
        "title":    "Coupon or Promo Code Not Applying",
        "doc_type": "faq",
        "content":  (
            "Common reasons a coupon code may not apply: "
            "(1) Cache issue — the promotion cache may be stale. Resolution: flush the promotion cache for the user. "
            "(2) Coupon expired — check the coupon validity date in the promotions database. "
            "(3) Minimum order value not met — confirm order total meets the coupon threshold. "
            "(4) Single-use coupon already redeemed — check redemption logs. "
            "(5) Coupon not applicable on sale items — verify exclusion rules. "
            "For cache issues, ask the customer to clear their browser cache or try in incognito mode."
        ),
    },
    {
        "title":    "Account Locked or Login Issues",
        "doc_type": "faq",
        "content":  (
            "Accounts are automatically locked after 5 consecutive failed login attempts as a security measure. "
            "To unlock: (1) Verify the customer identity using registered email and phone number. "
            "(2) Unlock the account from the admin panel under User Management. "
            "(3) Send a password reset link to the registered email. "
            "(4) If suspicious activity is detected (different device/location), escalate to the security team. "
            "Customers can also self-unlock via the 'Forgot Password' flow on the app or website."
        ),
    },
    {
        "title":    "Order Not Delivered — Status Shows Delivered",
        "doc_type": "faq",
        "content":  (
            "If the order status shows 'Delivered' but the customer has not received it: "
            "(1) Check the delivery proof/photo from the courier partner's system. "
            "(2) Verify the delivery address on the order matches the customer's registered address. "
            "(3) If proof is invalid or incorrect address was used, raise a dispute with the courier. "
            "(4) Re-ship the order or process a full refund within 24 hours of investigation. "
            "(5) For high-value orders, a police complaint may be required before reshipment."
        ),
    },
]


def seed_knowledge_base():
    db = SessionLocal()
    try:
        count = db.query(models.KnowledgeBase).count()
        if count > 0:
            return  # Already seeded

        for faq in DEFAULT_FAQS:
            entry = models.KnowledgeBase(
                title    = faq["title"],
                content  = faq["content"],
                doc_type = faq["doc_type"],
            )
            db.add(entry)
            db.commit()
            db.refresh(entry)

            chunks = add_document(
                kb_id    = entry.id,
                title    = entry.title,
                content  = entry.content,
                doc_type = entry.doc_type,
            )
            entry.chunk_count = chunks
            db.commit()

        print(f"✅ Seeded {len(DEFAULT_FAQS)} default FAQs into knowledge base")
    finally:
        db.close()


seed_users()
seed_knowledge_base()
