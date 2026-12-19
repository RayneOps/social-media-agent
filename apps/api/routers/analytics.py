from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session as DbSession

from database import get_db
from models import ContentItem
from security import OrgContext, require_org

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/summary/{org_id}")
def get_analytics_summary(ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    items = db.query(ContentItem).filter(ContentItem.organization_id == ctx.org_id).all()
    count = lambda s: sum(1 for i in items if i.status == s)  # noqa: E731
    attempted = count("PUBLISHED") + count("SIMULATED_PUBLISHED") + count("FAILED")
    succeeded = count("PUBLISHED") + count("SIMULATED_PUBLISHED")
    return {
        "total_posts": len(items),
        "published_posts": count("PUBLISHED"),
        "simulated_published_posts": count("SIMULATED_PUBLISHED"),
        "pending_approval": count("AWAITING_APPROVAL"),
        "approved_posts": count("APPROVED"),
        "failed_posts": count("FAILED"),
        "publishing_success_rate": round(succeeded / attempted * 100, 1) if attempted else None,
        # No platform analytics integration exists. These are deliberately null, not fabricated.
        "total_impressions": None,
        "total_engagement": None,
        "follower_growth": None,
        "platform_metrics_source": "unavailable",
    }
