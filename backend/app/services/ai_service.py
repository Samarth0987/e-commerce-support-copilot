"""
AI Service — Google Gemini Integration
======================================
Uses Gemini 1.5 Flash to perform real AI-powered:
  1. Ticket investigation (root cause + findings)
  2. Resolution suggestion
  3. Priority classification
  4. Agent reply drafting

Falls back gracefully to rule-based simulation if
GEMINI_API_KEY is not set (so the app always works).
"""

import os
import re
import random
import logging
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

log = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
_gemini_model = None


def _get_model():
    """Lazily initialise the Gemini model (singleton)."""
    global _gemini_model
    if _gemini_model is not None:
        return _gemini_model
    if not GEMINI_API_KEY:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        _gemini_model = genai.GenerativeModel("gemini-1.5-flash")
        log.info("✅ Gemini AI model initialised")
        return _gemini_model
    except Exception as e:
        log.warning(f"⚠ Gemini init failed: {e}")
        return None


def _call_gemini(prompt: str) -> Optional[str]:
    """Call Gemini and return text, or None on failure."""
    model = _get_model()
    if model is None:
        return None
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        log.warning(f"⚠ Gemini call failed: {e}")
        return None


# ─────────────────────────────────────────────────────────────────────────────
# 1. TICKET INVESTIGATION
# ─────────────────────────────────────────────────────────────────────────────

INVESTIGATION_PROMPT = """You are an expert AI investigation system for an e-commerce customer support platform.

Analyze the following support ticket and provide a structured investigation report.

{rag_context}

--- TICKET ---
Type:        {ticket_type}
{payment_line}{order_line}{refund_line}Description: {description}
--------------

Use the knowledge base sources above (if any) to make your analysis more accurate.
Respond in EXACTLY this format (no extra text):
SUMMARY: <2-3 sentences explaining what the investigation found>
ROOT_CAUSE: <one sentence root cause>
RESOLUTION: <short action phrase, e.g. "Process Full Refund", "Recreate Order", "Flush Promotion Cache", "Unlock Account">
PRIORITY: <High | Medium | Low>
SOURCES_USED: <comma-separated source titles that were relevant, or "None">
"""


def investigate_ticket(
    ticket_type: str,
    description: str,
    payment_id: Optional[str] = None,
    order_id: Optional[str] = None,
    refund_id: Optional[str] = None,
    rag_context: str = "",
) -> dict:
    """
    Investigate a ticket using Gemini AI + RAG context.
    Returns dict with: summary, root_cause, resolution, priority, findings,
                       ai_powered, sources_used
    """
    prompt = INVESTIGATION_PROMPT.format(
        ticket_type  = ticket_type,
        payment_line = f"Payment ID: {payment_id}\n" if payment_id else "",
        order_line   = f"Order ID:   {order_id}\n"   if order_id   else "",
        refund_line  = f"Refund ID:  {refund_id}\n"  if refund_id  else "",
        description  = description,
        rag_context  = rag_context or "(No knowledge base sources retrieved)",
    )

    raw = _call_gemini(prompt)

    if raw:
        parsed = _parse_key_value(raw)
        summary      = parsed.get("SUMMARY",      "")
        root_cause   = parsed.get("ROOT_CAUSE",   "")
        resolution   = parsed.get("RESOLUTION",   "")
        priority     = parsed.get("PRIORITY",     "Medium")
        sources_used = parsed.get("SOURCES_USED", "None")

        if priority not in ("High", "Medium", "Low"):
            priority = "Medium"

        findings = _build_findings(ticket_type, payment_id, order_id, refund_id,
                                   ai_summary=summary, root_cause=root_cause)
        return {
            "summary":      summary,
            "root_cause":   root_cause,
            "resolution":   resolution,
            "priority":     priority,
            "findings":     findings,
            "ai_powered":   True,
            "sources_used": sources_used,
        }

    # ── Fallback ─────────────────────────────────────────────────────────────
    log.info("Using rule-based investigation (Gemini not available)")
    result = _fallback_investigation(
        ticket_type,
        description,
        payment_id,
        order_id,
        refund_id,
        rag_context=rag_context,
    )
    result["sources_used"] = ", ".join(_extract_source_titles(rag_context)) or "None"
    return result


# ─────────────────────────────────────────────────────────────────────────────
# 2. AGENT REPLY SUGGESTION
# ─────────────────────────────────────────────────────────────────────────────

REPLY_PROMPT = """You are a professional, empathetic e-commerce customer support agent.

A customer has raised the following support ticket:

{rag_context}

--- TICKET ---
Type:        {ticket_type}
Issue:       {description}
AI Finding:  {summary}
Resolution:  {resolution}
--------------

Using any relevant knowledge base sources above (if available), write a professional reply
to the customer (3-4 sentences) that:
1. Acknowledges the issue warmly
2. Briefly explains what was found / what caused the issue
3. States the exact action being taken to fix it
4. Sets clear expectations (timeline or next steps)

Rules:
- Write in first person as the support agent
- Do NOT use placeholders like [Customer Name] or [Agent Name]
- Be concise, friendly, and professional
- Do not start with "Dear" or "Hello"
"""


def suggest_agent_reply(
    ticket_type: str,
    description: str,
    summary: str,
    resolution: str,
    rag_context: str = "",
) -> str:
    """
    Generate an AI-powered agent reply draft using Gemini + RAG context.
    Falls back to a template if Gemini is unavailable.
    """
    prompt = REPLY_PROMPT.format(
        ticket_type = ticket_type,
        description = description,
        summary     = summary or "Issue identified by AI investigation.",
        resolution  = resolution or "Appropriate resolution will be applied.",
        rag_context = rag_context or "",
    )

    reply = _call_gemini(prompt)
    if reply:
        return reply

    # ── Fallback template ────────────────────────────────────────────────────
    return _fallback_reply(ticket_type, summary, resolution)


# ─────────────────────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def _parse_key_value(text: str) -> dict:
    """Parse KEY: value lines from Gemini output."""
    result = {}
    for line in text.split("\n"):
        if ":" in line:
            key, _, value = line.partition(":")
            result[key.strip().upper()] = value.strip()
    return result


def _build_findings(ticket_type, payment_id, order_id, refund_id,
                    ai_summary="", root_cause=""):
    """Build the findings dict shown in the AI panel."""
    gateways = ["Razorpay", "Paytm", "PhonePe", "Stripe"]
    banks    = ["HDFC Bank", "SBI", "ICICI Bank", "Axis Bank"]

    if ticket_type == "Payment":
        return {
            "paymentFound":  bool(payment_id),
            "paymentStatus": "SUCCESS",
            "orderCreated":  False,
            "amount":        f"₹{random.randint(499, 9999)}",
            "gateway":       random.choice(gateways),
            "failureReason": root_cause or "Order service timeout",
        }
    if ticket_type == "Refund":
        from datetime import datetime, timedelta
        est = (datetime.utcnow() + timedelta(days=5)).strftime("%Y-%m-%d")
        return {
            "refundInitiated": True,
            "refundStatus":    "PROCESSING",
            "estimatedDate":   est,
            "bankName":        random.choice(banks),
        }
    if ticket_type == "Order":
        return {
            "orderFound":    bool(order_id),
            "orderStatus":   "DELIVERED",
            "itemOrdered":   "Requested Product",
            "itemDelivered": "Incorrect Product",
            "warehouseError": True,
        }
    if ticket_type == "Technical":
        return {
            "couponExists":  True,
            "couponStatus":  "ACTIVE",
            "issueType":     root_cause or "Cache Stale",
            "affectedUsers": random.randint(5, 30),
        }
    return {
        "accountFound":      True,
        "lockReason":        root_cause or "Security lockout",
        "suspiciousActivity": False,
    }


def _extract_source_titles(rag_context: str) -> list[str]:
    return re.findall(r"\[Source \d+ [^\]]*\]: (.+)", rag_context or "")


def _payment_case_from_context(description: str, rag_context: str) -> Optional[str]:
    haystack = f"{description} {rag_context}".lower()
    rules = [
        ("cashback_missing", ("cashback", "campaign", "offer")),
        ("coupon_issue", ("coupon", "promo", "discount")),
        ("refund_delay", ("refund", "credited", "credit back", "bank transfer")),
        ("payment_order_missing", ("payment", "deducted", "order", "not created")),
    ]
    for case, needles in rules:
        if any(needle in haystack for needle in needles):
            return case
    return None


def _fallback_investigation(ticket_type, description, payment_id, order_id, refund_id, rag_context=""):
    from datetime import datetime, timedelta
    gateways = ["Razorpay", "Paytm", "PhonePe"]
    banks    = ["HDFC Bank", "SBI", "ICICI Bank"]
    est      = (datetime.utcnow() + timedelta(days=5)).strftime("%Y-%m-%d")

    if ticket_type == "Payment":
        payment_case = _payment_case_from_context(description, rag_context)
        if payment_case == "cashback_missing":
            return {
                "summary": (
                    f"Payment {payment_id or 'ID'} succeeded, but the cashback benefit was not applied "
                    "after checkout. The issue appears related to campaign eligibility validation or delayed reward posting."
                ),
                "root_cause": "Cashback offer validation did not complete for the successful transaction.",
                "resolution": "Verify Campaign Eligibility & Apply Cashback",
                "priority": "Medium",
                "findings": {
                    "paymentFound": bool(payment_id),
                    "paymentStatus": "SUCCESS",
                    "orderCreated": True,
                    "amount": f"₹{random.randint(499,9999)}",
                    "gateway": random.choice(gateways),
                    "failureReason": "Cashback posting validation failed",
                },
                "ai_powered": False,
            }

        if payment_case == "coupon_issue":
            return {
                "summary": (
                    "The payment flow completed, but the discount logic did not apply correctly during checkout. "
                    "The likely cause is a stale promotion cache or coupon eligibility mismatch."
                ),
                "root_cause": "Promotion validation failed during checkout.",
                "resolution": "Validate Coupon & Reprocess Benefit",
                "priority": "Medium",
                "findings": {
                    "paymentFound": bool(payment_id),
                    "paymentStatus": "SUCCESS",
                    "orderCreated": True,
                    "amount": f"₹{random.randint(499,9999)}",
                    "gateway": random.choice(gateways),
                    "failureReason": "Promotion validation failure",
                },
                "ai_powered": False,
            }

    templates = {
        "Payment": {
            "summary":    f"Payment {payment_id or 'ID'} was processed successfully by the gateway but the order was not created due to an internal service timeout.",
            "root_cause": "Order service timeout during post-payment processing.",
            "resolution": "Create Order Automatically",
            "priority":   "High",
            "findings":   {
                "paymentFound": bool(payment_id), "paymentStatus": "SUCCESS",
                "orderCreated": False, "amount": f"₹{random.randint(499,9999)}",
                "gateway": random.choice(gateways), "failureReason": "Order service timeout",
            },
        },
        "Refund": {
            "summary":    f"Refund for order {order_id or 'ID'} has been initiated and is in PROCESSING state. Bank settlement takes 5-7 business days.",
            "root_cause": "Bank processing delay.",
            "resolution": "Escalate to Payment Gateway",
            "priority":   "Medium",
            "findings":   {
                "refundInitiated": True, "refundStatus": "PROCESSING",
                "estimatedDate": est, "bankName": random.choice(banks),
            },
        },
        "Order": {
            "summary":    f"Order {order_id or 'ID'} was delivered but with an incorrect item due to a warehouse pick-and-pack error.",
            "root_cause": "Warehouse pick-and-pack error.",
            "resolution": "Initiate Return & Re-ship Correct Item",
            "priority":   "High",
            "findings":   {
                "orderFound": bool(order_id), "orderStatus": "DELIVERED",
                "itemOrdered": "Requested Product", "itemDelivered": "Incorrect Product",
                "warehouseError": True,
            },
        },
        "Technical": {
            "summary":    "The coupon exists and is ACTIVE in the database, but validation is failing due to a stale promotion cache entry.",
            "root_cause": "Stale promotion cache.",
            "resolution": "Flush Promotion Cache",
            "priority":   "Medium",
            "findings":   {
                "couponExists": True, "couponStatus": "ACTIVE",
                "issueType": "Cache Stale", "affectedUsers": random.randint(5,30),
            },
        },
        "Account": {
            "summary":    "Account was automatically locked by the security system after multiple failed login attempts. No suspicious activity detected.",
            "root_cause": "Brute-force protection triggered.",
            "resolution": "Unlock Account & Send Reset Link",
            "priority":   "Low",
            "findings":   {
                "accountFound": True, "lockReason": "Brute force protection",
                "suspiciousActivity": False,
            },
        },
    }

    data = templates.get(ticket_type, templates["Technical"])
    return {**data, "ai_powered": False}


def _fallback_reply(ticket_type: str, summary: str, resolution: str) -> str:
    payment_summary = (summary or "").lower()
    if ticket_type == "Payment" and "cashback" in payment_summary:
        return (
            "Thank you for reporting this. We reviewed the transaction and confirmed that your payment succeeded, "
            "but the cashback benefit was not applied correctly after checkout. We are now running the "
            f"'{resolution}' process and will update the cashback within 24 hours if the offer terms were met. "
            "We appreciate your patience while we correct this."
        )

    templates = {
        "Payment":   f"Thank you for bringing this to our attention. Our investigation confirms that your payment was successfully processed, however the order was not created due to a temporary service interruption. We have initiated the '{resolution}' process and your order will be confirmed within 24 hours. We sincerely apologize for the inconvenience.",
        "Refund":    f"We understand how frustrating a delayed refund can be. Our team has reviewed your case and confirmed that the refund has been initiated from our end. The '{resolution}' action has been taken and the amount should reflect in your account within 5-7 business days depending on your bank. Thank you for your patience.",
        "Order":     f"We sincerely apologize for the incorrect item you received — this is not the experience we want for you. Our team has identified a pick-and-pack error at the warehouse and has initiated the '{resolution}' process. A return label will be emailed to you within 2 hours and the correct item will be dispatched immediately. We appreciate your understanding.",
        "Technical": f"Thank you for reporting this issue. Our AI investigation identified the root cause and the '{resolution}' process has been executed. Please clear your browser cache and try again — the issue should be resolved. If you continue to face problems, please reply to this message.",
        "Account":   f"We have reviewed your account security status and confirmed there is no suspicious activity. The '{resolution}' process has been completed and you should now be able to log in. A password reset link has been sent to your registered email for your security. Please let us know if you need further assistance.",
    }
    return templates.get(ticket_type, f"Thank you for contacting support. We have reviewed your ticket and initiated the '{resolution}' process. Please allow 24-48 hours for this to reflect. We apologize for any inconvenience caused.")
