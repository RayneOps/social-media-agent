from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DbSession

from config import get_settings
from database import get_db
from schemas import EngagementAction
from security import WRITER_ROLES, OrgContext, audit, require_org

router = APIRouter(prefix="/engagement", tags=["Engagement Assistance"])

# No social inbox/listening integration exists. In mock mode, clearly-labelled
# sample data is returned so the UI can be exercised. It is never presented as real.
_SAMPLE = [
    {
        "id": "sample_1",
        "platform": "linkedin",
        "author": "Sample Author",
        "content": "Looking for recommendations on scaling B2B content workflows without losing brand voice.",
        "suggested_reply": "A structured brand-training step plus a weekly approval batch helps keep voice consistent.",
        "score": 94,
        "sample": True,
    }
]


@router.get("/opportunities/{org_id}")
def get_engagement_opportunities(ctx: OrgContext = Depends(require_org)):
    if get_settings().SOCIAL_PUBLISH_MODE == "mock":
        return {"source": "sample", "items": _SAMPLE}
    return {"source": "unavailable", "items": []}


@router.post("/action/{org_id}")
def execute_engagement_action(data: EngagementAction, ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    ctx.require(WRITER_ROLES, "perform engagement actions")
    if get_settings().SOCIAL_PUBLISH_MODE != "mock":
        raise HTTPException(status_code=501, detail="Live engagement actions are not implemented")
    audit(db, ctx, "engagement.simulated_action", data.model_dump())
    db.commit()
    return {"status": "simulated", "simulated": True, "action": data.action_type, "opportunity_id": data.opportunity_id}
