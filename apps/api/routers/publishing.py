from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DbSession

from database import get_db
from models import User
from security import APPROVER_ROLES, audit, get_current_user, load_item_for_user
from services.publishing_service import PublishRejected, publish_item
from services.social_adapters import LivePublishingDisabled

router = APIRouter(prefix="/publishing", tags=["Publishing"])


@router.post("/trigger/{item_id}")
def trigger_publishing(item_id: str, user: User = Depends(get_current_user), db: DbSession = Depends(get_db)):
    item, ctx = load_item_for_user(db, user, item_id)
    ctx.require(APPROVER_ROLES, "publish content")
    try:
        result = publish_item(db, item)
    except PublishRejected as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)
    except LivePublishingDisabled as e:
        raise HTTPException(status_code=503, detail=str(e))
    audit(db, ctx, "content.publish_attempt", {"item_id": str(item.id), "result_status": result["status"], "mode": result["publish_mode"]})
    db.commit()
    return result
