from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=256)
    full_name: str = Field(..., min_length=1, max_length=255)
    organization_name: str = Field(..., min_length=1, max_length=255)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., max_length=256)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    organization_id: str
    organization_slug: str
    role: str
    email_verified: bool


class BusinessProfileCreate(BaseModel):
    business_name: str = Field(..., min_length=1, max_length=255)
    industry: str = Field(..., min_length=1, max_length=255)
    description: str = Field(..., min_length=1, max_length=5000)
    website: Optional[str] = Field(None, max_length=255)
    country: str = Field(..., min_length=1, max_length=100)
    time_zone: str = Field(..., min_length=1, max_length=100)
    products_and_services: Optional[str] = Field(None, max_length=5000)
    target_audience: Optional[str] = Field(None, max_length=5000)
    business_goals: Optional[str] = Field(None, max_length=5000)


class BrandGuidelineCreate(BaseModel):
    voice_tone: str = Field("Professional", max_length=100)
    preferred_tone_description: Optional[str] = Field(None, max_length=5000)
    words_to_avoid: Optional[str] = Field(None, max_length=2000)
    preferred_hashtags: Optional[str] = Field(None, max_length=2000)
    brand_terminology: Optional[str] = Field(None, max_length=5000)
    topics_to_avoid: Optional[str] = Field(None, max_length=2000)


class KnowledgeCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    file_type: str = Field("manual", pattern="^(pdf|docx|txt|url|manual)$")
    content: str = Field(..., min_length=1, max_length=200_000)


class PostingScheduleCreate(BaseModel):
    platform: str
    posts_per_week: int = Field(3, ge=0, le=50)
    preferred_days: List[str] = ["Monday", "Wednesday", "Friday"]
    preferred_times: List[str] = ["09:00"]
    content_categories: Dict[str, float] = {"Educational": 0.4, "Promotional": 0.3, "Brand awareness": 0.3}
    preferred_formats: List[str] = ["text", "image"]
    engagement_target: int = Field(3, ge=0, le=100)


class PricingQuoteRequest(BaseModel):
    platforms: List[str] = ["linkedin", "facebook", "instagram", "x"]
    schedules: List[PostingScheduleCreate]
    engagement_target_total: int = Field(15, ge=0, le=1000)


class PricingQuoteResponse(BaseModel):
    monthly_price: float
    breakdown: Dict[str, Any]
    included_allowances: Dict[str, Any]


class ContentItemUpdate(BaseModel):
    """Only the caption is editable. Status changes go through the approval endpoints."""
    model_config = ConfigDict(extra="forbid")
    caption: str = Field(..., min_length=1, max_length=5000)


class ContentItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    organization_id: UUID
    platform: str
    category: str
    format: str
    caption: str
    media_url: Optional[str]
    scheduled_time: datetime
    status: str
    approval_revision: int
    approved_revision: Optional[int]
    approved_at: Optional[datetime]
    ai_provider: str
    ai_model: Optional[str]
    publish_mode: Optional[str]
    external_post_id: Optional[str]
    published_at: Optional[datetime]
    error_details: Optional[str]
    created_at: Optional[datetime]


class EngagementAction(BaseModel):
    opportunity_id: str
    action_type: str = Field(..., pattern="^(reply|like|save)$")
    comment_text: Optional[str] = Field(None, max_length=2000)


class CheckoutRequest(BaseModel):
    plan_name: str = Field(..., min_length=1, max_length=100)
