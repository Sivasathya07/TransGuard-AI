from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.models.database import get_db, Admin
from app.core.security import verify_password, create_access_token, hash_password
from app.api.deps import get_current_user, require_admin
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/auth", tags=["auth"])

class LoginRequest(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "viewer"  # admin | operator | viewer
    full_name: Optional[str] = None

class UserUpdate(BaseModel):
    password: Optional[str] = None
    role: Optional[str] = None
    full_name: Optional[str] = None

@router.post("/login", response_model=Token)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(Admin).filter(Admin.username == body.username).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({
        "sub": user.username,
        "role": user.role,
        "name": user.full_name or user.username,
    })
    return {"access_token": token, "token_type": "bearer"}

@router.get("/me")
def get_me(user: Admin = Depends(get_current_user)):
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "full_name": user.full_name or user.username,
    }

# ── User Management (admin only) ──────────────────────────────────────────────

@router.get("/users")
def list_users(db: Session = Depends(get_db), admin: Admin = Depends(require_admin)):
    users = db.query(Admin).all()
    return [{"id": u.id, "username": u.username, "role": u.role, "full_name": u.full_name or u.username} for u in users]

@router.post("/users")
def create_user(body: UserCreate, db: Session = Depends(get_db), admin: Admin = Depends(require_admin)):
    if body.role not in ("admin", "operator"):
        raise HTTPException(400, "Role must be admin or operator")
    if db.query(Admin).filter(Admin.username == body.username).first():
        raise HTTPException(400, "Username already exists")
    user = Admin(
        username=body.username,
        hashed_password=hash_password(body.password),
        role=body.role,
        full_name=body.full_name or body.username,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "username": user.username, "role": user.role, "full_name": user.full_name}

@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserUpdate, db: Session = Depends(get_db), admin: Admin = Depends(require_admin)):
    user = db.query(Admin).filter(Admin.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    if body.password:
        user.hashed_password = hash_password(body.password)
    if body.role:
        if body.role not in ("admin", "operator"):
            raise HTTPException(400, "Invalid role")
        user.role = body.role
    if body.full_name:
        user.full_name = body.full_name
    db.commit()
    return {"id": user.id, "username": user.username, "role": user.role, "full_name": user.full_name}

@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: Admin = Depends(require_admin)):
    user = db.query(Admin).filter(Admin.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    if user.username == "admin":
        raise HTTPException(400, "Cannot delete the default admin")
    db.delete(user)
    db.commit()
    return {"status": "deleted"}
