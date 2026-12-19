import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DbSession

from config import get_settings
from database import get_db
from models import Subscription
from schemas import CheckoutRequest
from security import BILLING_ROLES, OrgContext, audit, require_org

router = APIRouter(prefix="/payments", tags=["Payments & Subscriptions"])


@router.post("/checkout/{org_id}")
def initiate_checkout(data: CheckoutRequest, ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    """Mock checkout. It never activates a subscription: activation must come from a verified payment webhook,
    which does not exist yet."""
    ctx.require(BILLING_ROLES, "manage billing")
    if get_settings().PAYMENTS_MODE != "mock":
        raise HTTPException(status_code=501, detail="Live Paystack checkout is not implemented")
    reference = f"mock_{secrets.token_hex(8)}"
    audit(db, ctx, "billing.mock_checkout_started", {"plan_name": data.plan_name, "reference": reference})
    db.commit()
    return {
        "status": "simulated",
        "simulated": True,
        "payments_mode": "mock",
        "reference": reference,
        "authorization_url": None,
        "note": "No charge was made and the subscription status was not changed.",
    }


@router.get("/subscription/{org_id}")
def get_subscription(ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.organization_id == ctx.org_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return {
        "plan_name": sub.plan_name,
        "status": sub.status,
        "monthly_price": sub.monthly_price,
        "current_period_end": sub.current_period_end,
    }
