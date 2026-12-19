from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session as DbSession

from database import get_db
from models import BrandGuideline, BusinessProfile, KnowledgeDocument
from schemas import BrandGuidelineCreate, BusinessProfileCreate, KnowledgeCreate
from security import WRITER_ROLES, OrgContext, audit, require_org

router = APIRouter(prefix="/onboarding", tags=["Onboarding & AI Training"])


def _upsert(db, model, org_id, values: dict):
    row = db.query(model).filter(model.organization_id == org_id).first()
    if row:
        for k, v in values.items():
            setattr(row, k, v)
    else:
        row = model(organization_id=org_id, **values)
        db.add(row)
    return row


@router.get("/status/{org_id}")
def onboarding_status(ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    profile = db.query(BusinessProfile).filter(BusinessProfile.organization_id == ctx.org_id).first()
    guideline = db.query(BrandGuideline).filter(BrandGuideline.organization_id == ctx.org_id).first()
    return {
        "business_profile_complete": profile is not None,
        "brand_guidelines_complete": guideline is not None,
        "business_profile": None if not profile else {c: getattr(profile, c) for c in BusinessProfileCreate.model_fields},
        "brand_guidelines": None if not guideline else {c: getattr(guideline, c) for c in BrandGuidelineCreate.model_fields},
    }


@router.post("/business-profile/{org_id}")
def save_business_profile(data: BusinessProfileCreate, ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    ctx.require(WRITER_ROLES, "edit the business profile")
    _upsert(db, BusinessProfile, ctx.org_id, data.model_dump())
    audit(db, ctx, "onboarding.business_profile_saved")
    db.commit()
    return {"status": "success", "message": "Business profile saved successfully"}


@router.post("/brand-guidelines/{org_id}")
def save_brand_guidelines(data: BrandGuidelineCreate, ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    ctx.require(WRITER_ROLES, "edit brand guidelines")
    _upsert(db, BrandGuideline, ctx.org_id, data.model_dump())
    audit(db, ctx, "onboarding.brand_guidelines_saved")
    db.commit()
    return {"status": "success", "message": "Brand guidelines saved successfully"}


@router.post("/knowledge/{org_id}")
def upload_knowledge(data: KnowledgeCreate, ctx: OrgContext = Depends(require_org), db: DbSession = Depends(get_db)):
    ctx.require(WRITER_ROLES, "add knowledge documents")
    doc = KnowledgeDocument(organization_id=ctx.org_id, **data.model_dump())
    db.add(doc)
    db.flush()
    audit(db, ctx, "onboarding.knowledge_added", {"document_id": str(doc.id)})
    db.commit()
    return {"status": "success", "document_id": str(doc.id)}
