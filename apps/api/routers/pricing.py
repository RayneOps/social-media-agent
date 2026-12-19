from fastapi import APIRouter
from schemas import PricingQuoteRequest, PricingQuoteResponse
from services.pricing_service import pricing_service

router = APIRouter(prefix="/pricing", tags=["Pricing"])

@router.post("/quote", response_model=PricingQuoteResponse)
def get_pricing_quote(data: PricingQuoteRequest):
    schedules_dict = [s.model_dump() for s in data.schedules]
    quote = pricing_service.calculate_quote(
        platforms=data.platforms,
        schedules=schedules_dict,
        engagement_target_total=data.engagement_target_total
    )
    return quote
