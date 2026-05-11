from sqlmodel import Session, select
from models import User, RefreshToken

class AuthRepository:
    @staticmethod
    def get_user_by_email(session: Session, email: str) -> User | None:
        return session.exec(select(User).where(User.email == email)).first()

    @staticmethod
    def save_refresh_token(session: Session, token_data: RefreshToken):
        session.add(token_data)
        session.commit()
        session.refresh(token_data)
        return token_data

    @staticmethod
    def get_refresh_token(session: Session, token_str: str) -> RefreshToken | None:
        return session.exec(select(RefreshToken).where(RefreshToken.token == token_str)).first()