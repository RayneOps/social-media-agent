from datetime import timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DbSession

from database import get_db
from models import BrandGuideline, BusinessProfile, ContentItem, User, utcnow
from schemas import ContentItemOut, ContentItemUpdate
from security import APPROVER_ROLES, WRITER_ROLES, OrgContext, audit, get_current_user, load_item_for_user, require_org
from services.ai_service import AIProviderError, GenerationRequest, get_provider

router = APIRouter(prefix="/calendar", tags=["Content Calendar & Approvals"])

PLATFORMS = ["linkedin", "facebook", "instagram", "x"]
CATEGORIES = ["Educational", "Promotional", "Brand awareness", "Industry news"]
FORMATS = ["text", "image", "carousel"]


@router.get("/items/{org_id}", response_model=List[ContentItemOut])
def get_content_items(ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    return (
        db.query(ContentItem)
        .filter(ContentItem.organization_id == ctx.org_id)
        .order_by(ContentItem.scheduled_time)
        .all()
    )


@router.post("/generate/{org_id}")
def generate_weekly_content(ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    ctx.require(WRITER_ROLES, "generate content")
    profile = db.query(BusinessProfile).filter(BusinessProfile.organization_id == ctx.org_id).first()
    if not profile:
        raise HTTPException(status_code=409, detail="Complete the business profile before generating content")
    guideline = db.query(BrandGuideline).filter(BrandGuideline.organization_id == ctx.org_id).first()

    try:
        provider = get_provider()
    except AIProviderError as e:
        raise HTTPException(status_code=503, detail=f"AI provider unavailable: {e}")

    # Generate everything first; persist only if every call succeeded (no partial / mixed-provider batches).
    results = []
    for i, platform in enumerate(PLATFORMS):
        req = GenerationRequest(
            platform=platform,
            category=CATEGORIES[i % len(CATEGORIES)],
            format_type=FORMATS[i % len(FORMATS)],
            business_name=profile.business_name,
            industry=profile.industry,
            brand_tone=guideline.voice_tone if guideline else "Professional",
            description=profile.description,
            target_audience=profile.target_audience,
            words_to_avoid=guideline.words_to_avoid if guideline else None,
            preferred_hashtags=guideline.preferred_hashtags if guideline else None,
        )
        try:
            results.append((req, provider.generate(req)))
        except AIProviderError as e:
            raise HTTPException(status_code=502, detail=f"{provider.name} generation failed: {e}")

    base_time = utcnow().replace(minute=0, second=0, microsecond=0) + timedelta(days=1)
    for i, (req, res) in enumerate(results):
        db.add(
            ContentItem(
                organization_id=ctx.org_id,
                platform=req.platform,
                category=req.category,
                format=req.format_type,
                caption=res.caption,
                media_url=res.media_url,
                scheduled_time=base_time + timedelta(days=i),
                status="AWAITING_APPROVAL",
                ai_provider=res.provider,
                ai_model=res.model,
            )
        )
    audit(db, ctx, "content.generated", {"count": len(results), "provider": provider.name, "model": provider.model})
    db.commit()
    return {"status": "success", "generated_count": len(results), "ai_provider": provider.name, "ai_model": provider.model}


@router.patch("/item/{item_id}", response_model=ContentItemOut)
def update_content_item(item_id: str, data: ContentItemUpdate, user: User = Depends(get_current_user), db: DbSession = Depends(get_db)):
    item, ctx = load_item_for_user(db, user, item_id)
    ctx.require(WRITER_ROLES, "edit content")
    if item.status in {"PUBLISHING", "PUBLISHED", "SIMULATED_PUBLISHED", "CANCELLED"}:
        raise HTTPException(status_code=409, detail=f"Content in status {item.status} cannot be edited")
    if data.caption != item.caption:
        item.caption = data.caption
        item.approval_revision = (item.approval_revision or 1) + 1
        # Any edit invalidates a prior approval.
        if item.status in {"APPROVED", "FAILED", "DRAFT"}:
            item.status = "AWAITING_APPROVAL"
        audit(db, ctx, "content.edited", {"item_id": str(item.id), "revision": item.approval_revision})
    db.commit()
    db.refresh(item)
    return item


@router.post("/approve/{item_id}", response_model=ContentItemOut)
def approve_content_item(item_id: str, user: User = Depends(get_current_user), db: DbSession = Depends(get_db)):
    item, ctx = load_item_for_user(db, user, item_id)
    ctx.require(APPROVER_ROLES, "approve content")
    if item.status != "AWAITING_APPROVAL":
        raise HTTPException(status_code=409, detail=f"Only AWAITING_APPROVAL content can be approved (current: {item.status})")
    item.status = "APPROVED"
    item.approved_revision = item.approval_revision
    item.approved_by = user.id
    item.approved_at = utcnow()
    audit(db, ctx, "content.approved", {"item_id": str(item.id), "revision": item.approval_revision})
    db.commit()
    db.refresh(item)
    return item


@router.post("/reject/{item_id}", response_model=ContentItemOut)
def reject_content_item(item_id: str, user: User = Depends(get_current_user), db: DbSession = Depends(get_db)):
    item, ctx = load_item_for_user(db, user, item_id)
    ctx.require(APPROVER_ROLES, "reject content")
    if item.status not in {"AWAITING_APPROVAL", "APPROVED"}:
        raise HTTPException(status_code=409, detail=f"Content in status {item.status} cannot be rejected")
    item.status = "DRAFT"
    item.approved_revision = None
    item.approved_by = None
    item.approved_at = None
    audit(db, ctx, "content.rejected", {"item_id": str(item.id)})
    db.commit()
    db.refresh(item)
    return item
