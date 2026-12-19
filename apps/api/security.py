"""Session authentication and tenant (organization) access control."""
from __future__ import annotations

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import timedelta
from typing import Iterable

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session as DbSession

from config import get_settings
from database import get_db
from models import AuditLog, ContentItem, OrganizationMember, Session, User, utcnow

APPROVER_ROLES = {"OWNER", "ADMIN"}
WRITER_ROLES = {"OWNER", "ADMIN", "EDITOR"}
BILLING_ROLES = {"OWNER"}


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_session(db: DbSession, user: User) -> str:
    raw = secrets.token_urlsafe(32)
    db.add(
        Session(
            user_id=user.id,
            token_hash=hash_token(raw),
            expires_at=utcnow() + timedelta(hours=get_settings().SESSION_TTL_HOURS),
        )
    )
    db.commit()
    return raw


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail, headers={"WWW-Authenticate": "Bearer"})


def get_current_session(
    authorization: str | None = Header(default=None),
    db: DbSession = Depends(get_db),
) -> Session:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise _unauthorized()
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise _unauthorized()
    sess = db.query(Session).filter(Session.token_hash == hash_token(token)).first()
    if not sess or sess.revoked_at is not None or sess.expires_at <= utcnow():
        raise _unauthorized("Session invalid or expired")
    return sess


def get_current_user(sess: Session = Depends(get_current_session)) -> User:
    return sess.user


@dataclass
class OrgContext:
    user: User
    member: OrganizationMember

    @property
    def org_id(self) -> uuid.UUID:
        return self.member.organization_id

    @property
    def role(self) -> str:
        return self.member.role

    def require(self, roles: Iterable[str], action: str) -> None:
        if self.role not in set(roles):
            raise HTTPException(status_code=403, detail=f"Role {self.role} may not {action}")


def parse_uuid(value: str, what: str = "id") -> uuid.UUID:
    try:
        return uuid.UUID(str(value))
    except (ValueError, AttributeError):
        # 404 rather than 400/500: do not reveal anything about malformed vs. foreign IDs.
        raise HTTPException(status_code=404, detail=f"{what} not found")


def org_context(db: DbSession, user: User, org_id: uuid.UUID) -> OrgContext:
    member = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user.id)
        .first()
    )
    if not member:
        # Same response as a non-existent org: no cross-tenant enumeration.
        raise HTTPException(status_code=404, detail="Organization not found")
    return OrgContext(user=user, member=member)


def require_org(org_id: str, user: User = Depends(get_current_user), db: DbSession = Depends(get_db)) -> OrgContext:
    """Dependency for routes with an `{org_id}` path parameter."""
    return org_context(db, user, parse_uuid(org_id, "Organization"))


def load_item_for_user(db: DbSession, user: User, item_id: str) -> tuple[ContentItem, OrgContext]:
    item = db.query(ContentItem).filter(ContentItem.id == parse_uuid(item_id, "Content item")).first()
    if not item:
        raise HTTPException(status_code=404, detail="Content item not found")
    try:
        ctx = org_context(db, user, item.organization_id)
    except HTTPException:
        raise HTTPException(status_code=404, detail="Content item not found")
    return item, ctx


def audit(db: DbSession, ctx: OrgContext, action: str, details: dict | None = None) -> None:
    db.add(AuditLog(organization_id=ctx.org_id, user_id=ctx.user.id, action=action, details=details or {}))
