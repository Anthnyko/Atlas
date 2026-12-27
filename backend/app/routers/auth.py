from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserLogin, UserOut
from app.core.login_throttle import login_throttle
from app.core.security import hash_password, verify_password, create_access_token
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

# Checked when the email is unknown, so both cases take equally long.
UNKNOWN_USER_HASH = hash_password("no account uses this password")


def find_user(email: str, db: Session) -> User | None:
    # Older accounts may contain capitals, and two may differ only by them, so
    # an exact match wins.
    return (
        db.query(User)
        .filter(func.lower(User.email) == email.lower())
        .order_by((User.email == email).desc(), User.id)
        .first()
    )


@router.post("/register", response_model=UserOut)
def register(user: UserCreate, db: Session = Depends(get_db)):
    email_taken = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Email already registered."
    )
    if find_user(user.email, db):
        raise email_taken

    new_user = User(email=user.email, hashed_password=hash_password(user.password))
    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        # Another request registered this email after the check above.
        db.rollback()
        raise email_taken
    db.refresh(new_user)

    return new_user


@router.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    throttle_key = user.email.lower()
    wait_seconds = login_throttle.start_attempt(throttle_key)
    if wait_seconds:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Please try again later.",
            headers={"Retry-After": str(wait_seconds)},
        )

    db_user = find_user(user.email, db)
    password_hash = db_user.hashed_password if db_user else UNKNOWN_USER_HASH
    password_matches = verify_password(user.password, password_hash)
    if not db_user or not password_matches:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    login_throttle.clear(throttle_key)
    token = create_access_token({"sub": str(db_user.id), "ver": db_user.token_version})

    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Cancels all of this user's tokens, so it signs out every device.
    current_user.token_version = User.token_version + 1
    db.commit()
    return None
