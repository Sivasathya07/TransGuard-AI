from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.security import decode_token
from app.models.database import get_db, Admin

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Admin:
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(Admin).filter(Admin.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# Alias — any authenticated user
def get_current_admin(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Admin:
    return get_current_user(token, db)

def require_admin(user: Admin = Depends(get_current_user)) -> Admin:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

def require_operator_or_above(user: Admin = Depends(get_current_user)) -> Admin:
    if user.role not in ("admin", "operator"):
        raise HTTPException(status_code=403, detail="Operator or Admin access required")
    return user
