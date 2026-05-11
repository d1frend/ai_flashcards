from datetime import datetime, timedelta
from sqlmodel import Session
from fastapi import HTTPException, status
from models import RefreshToken
from repository import AuthRepository
from auth import create_access_token, create_refresh_token, verify_password, REFRESH_TOKEN_EXPIRE_DAYS

class AuthService:
    @staticmethod
    def login_user(session: Session, email: str, password: str):
        user = AuthRepository.get_user_by_email(session, email)
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(status_code=400, detail="Неверный email или пароль")
        
        access_token = create_access_token(data={"sub": user.email, "role": user.role.value})
        refresh_token_str = create_refresh_token(data={"sub": user.email})
        
        expires_at = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
        db_token = RefreshToken(token=refresh_token_str, expires_at=expires_at, user_id=user.id)
        AuthRepository.save_refresh_token(session, db_token)
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token_str,
            "token_type": "bearer",
            "role": user.role.value
        }

    @staticmethod
    def refresh_session(session: Session, refresh_token_str: str):
        db_token = AuthRepository.get_refresh_token(session, refresh_token_str)
        if not db_token or db_token.revoked or db_token.expires_at < datetime.utcnow():
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Недействительный refresh токен")
        
        user = db_token.user
        new_access_token = create_access_token(data={"sub": user.email, "role": user.role.value})
        return {"access_token": new_access_token, "token_type": "bearer"}

    @staticmethod
    def logout_user(session: Session, refresh_token_str: str):
        db_token = AuthRepository.get_refresh_token(session, refresh_token_str)
        if db_token:
            db_token.revoked = True
            session.commit()
        return {"message": "Успешный выход"}