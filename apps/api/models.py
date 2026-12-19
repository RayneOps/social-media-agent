import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    # Naive UTC for portability across SQLite and PostgreSQL "timestamp without time zone".
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    # Email verification is NOT implemented; accounts start unverified and this is surfaced to the UI.
    is_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    memberships = relationship("OrganizationMember", back_populates="user", cascade="all, delete-orphan")
    sessions = relationship("Session", back_populates="user", cascade="all, delete-orphan")


class Session(Base):
    __tablename__ = "sessions"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    # Only the SHA-256 of the bearer token is stored; the raw token is returned once at login.
    token_hash = Column(String(64), unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    revoked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="sessions")


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    members = relationship("OrganizationMember", back_populates="organization", cascade="all, delete-orphan")
    business_profile = relationship("BusinessProfile", back_populates="organization", uselist=False, cascade="all, delete-orphan")
    brand_guidelines = relationship("BrandGuideline", back_populates="organization", uselist=False, cascade="all, delete-orphan")
    knowledge_documents = relationship("KnowledgeDocument", back_populates="organization", cascade="all, delete-orphan")
    posting_schedules = relationship("PostingSchedule", back_populates="organization", cascade="all, delete-orphan")
    content_items = relationship("ContentItem", back_populates="organization", cascade="all, delete-orphan")
    social_connections = relationship("SocialConnection", back_populates="organization", cascade="all, delete-orphan")
    subscription = relationship("Subscription", back_populates="organization", uselist=False, cascade="all, delete-orphan")


class OrganizationMember(Base):
    __tablename__ = "organization_members"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(50), nullable=False, default="EDITOR")  # OWNER, ADMIN, EDITOR, VIEWER
    created_at = Column(DateTime, default=utcnow)

    organization = relationship("Organization", back_populates="members")
    user = relationship("User", back_populates="memberships")


class BusinessProfile(Base):
    __tablename__ = "business_profiles"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = Column(String(255), nullable=False)
    industry = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    website = Column(String(255), nullable=True)
    country = Column(String(100), nullable=False)
    time_zone = Column(String(100), nullable=False)
    products_and_services = Column(Text, nullable=True)
    target_audience = Column(Text, nullable=True)
    business_goals = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="business_profile")


class BrandGuideline(Base):
    __tablename__ = "brand_guidelines"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), unique=True, nullable=False)
    voice_tone = Column(String(100), nullable=False, default="Professional")
    preferred_tone_description = Column(Text, nullable=True)
    words_to_avoid = Column(Text, nullable=True)
    preferred_hashtags = Column(Text, nullable=True)
    brand_terminology = Column(Text, nullable=True)
    topics_to_avoid = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="brand_guidelines")


class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)  # pdf, docx, txt, url, manual
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    organization = relationship("Organization", back_populates="knowledge_documents")


class PostingSchedule(Base):
    __tablename__ = "posting_schedules"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)
    posts_per_week = Column(Integer, nullable=False, default=3)
    preferred_days = Column(JSON, nullable=False)
    preferred_times = Column(JSON, nullable=False)
    content_categories = Column(JSON, nullable=False)
    preferred_formats = Column(JSON, nullable=False)
    engagement_target = Column(Integer, default=3)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="posting_schedules")


class SocialConnection(Base):
    __tablename__ = "social_connections"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)
    account_name = Column(String(255), nullable=False)
    account_id = Column(String(255), nullable=False)
    is_connected = Column(Boolean, default=True)
    auth_data = Column(JSON, nullable=True)  # must be encrypted with ENCRYPTION_KEY once OAuth exists
    created_at = Column(DateTime, default=utcnow)

    organization = relationship("Organization", back_populates="social_connections")


class ContentItem(Base):
    __tablename__ = "content_items"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)
    category = Column(String(100), nullable=False)
    format = Column(String(50), nullable=False)
    caption = Column(Text, nullable=False)
    media_url = Column(String(500), nullable=True)
    scheduled_time = Column(DateTime, nullable=False)
    # DRAFT, AWAITING_APPROVAL, APPROVED, PUBLISHING, PUBLISHED, SIMULATED_PUBLISHED, FAILED, CANCELLED
    status = Column(String(50), nullable=False, default="AWAITING_APPROVAL")
    approval_revision = Column(Integer, nullable=False, default=1)
    approved_revision = Column(Integer, nullable=True)
    approved_by = Column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    # Provenance: which AI actually produced this caption. Never "nvidia" unless NVIDIA responded.
    ai_provider = Column(String(50), nullable=False, default="unknown")
    ai_model = Column(String(255), nullable=True)
    # Publishing: "mock" means nothing left this server.
    publish_mode = Column(String(20), nullable=True)
    external_post_id = Column(String(255), nullable=True)
    published_at = Column(DateTime, nullable=True)
    error_details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="content_items")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), unique=True, nullable=False)
    plan_name = Column(String(100), nullable=False, default="Trial")
    status = Column(String(50), nullable=False, default="TRIAL")  # TRIAL, PENDING_PAYMENT, ACTIVE, PAST_DUE, CANCELLED
    monthly_price = Column(Float, nullable=False, default=0.0)
    current_period_end = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="subscription")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id = Column(Uuid, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(255), nullable=False)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utcnow)
