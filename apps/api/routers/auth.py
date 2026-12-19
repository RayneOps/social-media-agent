import re
import uuid
from datetime import timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DbSession

from database import get_db
from models import Organization, OrganizationMember, Session, Subscription, User, utcnow
from schemas import TokenResponse, UserLogin, UserRegister
from security import create_session, get_current_session, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])
ph = PasswordHasher()  # argon2id with library defaults

# Pre-computed hash so unknown-email logins cost the same as wrong-password logins.
_DUMMY_HASH = ph.hash("timing-equaliser-not-a-password")


def _slugify(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:48] or "org"
    return f"{base}-{uuid.uuid4().hex[:6]}"


def _primary_membership(db: DbSession, user: User) -> OrganizationMember | None:
    return (
        db.query(OrganizationMember)
        .filter(OrganizationMember.user_id == user.id)
        .order_by(OrganizationMember.created_at)
        .first()
    )


def _token_response(token: str, user: User, member: OrganizationMember) -> TokenResponse:
    return TokenResponse(
        access_token=token,
        user_id=str(user.id),
        organization_id=str(member.organization_id),
        organization_slug=member.organization.slug,
        role=member.role,
        email_verified=bool(user.is_verified),
    )


@router.post("/register", response_model=TokenResponse)
def register(data: UserRegister, db: DbSession = Depends(get_db)):
    email = data.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(email=email, password_hash=ph.hash(data.password), full_name=data.full_name, is_verified=False)
    org = Organization(name=data.organization_name, slug=_slugify(data.organization_name))
    db.add_all([user, org])
    db.flush()
    member = OrganizationMember(organization_id=org.id, user_id=user.id, role="OWNER")
    sub = Subscription(
        organization_id=org.id,
        plan_name="Trial",
        status="TRIAL",
        monthly_price=0.0,
        current_period_end=utcnow() + timedelta(days=14),
    )
    db.add_all([member, sub])
    db.commit()
    db.refresh(member)

    token = create_session(db, user)
    return _token_response(token, user, member)


@router.post("/login", response_model=TokenResponse)
def login(data: UserLogin, db: DbSession = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    try:
        ph.verify(user.password_hash if user else _DUMMY_HASH, data.password)
    except (VerificationError, InvalidHashError):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    member = _primary_membership(db, user)
    if not member:
        raise HTTPException(status_code=403, detail="User has no organization")
    token = create_session(db, user)
    return _token_response(token, user, member)


@router.post("/logout")
def logout(sess: Session = Depends(get_current_session), db: DbSession = Depends(get_db)):
    db_sess = db.get(Session, sess.id)
    db_sess.revoked_at = utcnow()
    db.commit()
    return {"status": "logged_out"}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: DbSession = Depends(get_db)):
    memberships = db.query(OrganizationMember).filter(OrganizationMember.user_id == user.id).all()
    return {
        "user_id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "email_verified": bool(user.is_verified),
        "organizations": [
            {"organization_id": str(m.organization_id), "name": m.organization.name, "role": m.role} for m in memberships
        ],
    }
