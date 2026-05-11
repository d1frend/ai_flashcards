from contextlib import asynccontextmanager
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status, Query
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select, delete
from pydantic import BaseModel
from external_api import fetch_cover_image

from database import create_db_and_tables, get_session
from models import Deck, Card, User, UserRole
from pdf_utils import extract_text_from_pdf
from llm import generate_flashcards
from auth import get_password_hash, verify_password, create_access_token, get_current_user, get_current_admin
from services import AuthService
from s3_utils import init_s3_bucket, upload_file_to_s3, delete_file_from_s3, generate_presigned_url

@asynccontextmanager
async def lifespan(app: FastAPI):
    if not os.getenv("TESTING"):
        create_db_and_tables()
        try:
            init_s3_bucket()
        except Exception as e:
            print("S3 Init Error:", e)
    print("--- SYSTEM READY ---")
    yield

app = FastAPI(lifespan=lifespan)

origins = ["http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RefreshRequest(BaseModel):
    refresh_token: str

@app.post("/register")
def register(user: User, session: Session = Depends(get_session)):
    existing_user = session.exec(select(User).where(User.email == user.email)).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user.hashed_password = get_password_hash(user.hashed_password)
    user.role = UserRole.user
    session.add(user)
    session.commit()
    return {"message": "User created successfully"}

@app.post("/token")
def login(form_data: OAuth2PasswordRequestForm = Depends(), session: Session = Depends(get_session)):
    return AuthService.login_user(session, form_data.username, form_data.password)

@app.post("/refresh")
def refresh_token(request: RefreshRequest, session: Session = Depends(get_session)):
    return AuthService.refresh_session(session, request.refresh_token)

@app.post("/logout")
def logout(request: RefreshRequest, session: Session = Depends(get_session)):
    return AuthService.logout_user(session, request.refresh_token)


@app.get("/admin/users", response_model=List[User])
def get_all_users(session: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    return session.exec(select(User)).all()

@app.patch("/admin/users/{user_id}/make_admin")
def make_user_admin(user_id: int, session: Session = Depends(get_session), admin: User = Depends(get_current_admin)):
    user = session.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.role = UserRole.admin
    session.add(user)
    session.commit()
    return {"message": f"User {user.email} is now an Admin"}


# DECKS и S3
@app.get("/decks/")
def read_decks(
    search: Optional[str] = Query(None, description="Поиск по названию"),
    sort_by: str = Query("newest", description="Сортировка: newest, oldest, title_asc, title_desc"),
    page: int = Query(1, ge=1, description="Номер страницы"),
    limit: int = Query(6, ge=1, le=50, description="Количество на странице"),
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    query = select(Deck)
    
    if current_user.role != UserRole.admin:
        query = query.where(Deck.user_id == current_user.id)
        
    if search:
        query = query.where(Deck.title.ilike(f"%{search}%"))
        
    if sort_by == "newest":
        query = query.order_by(Deck.created_at.desc())
    elif sort_by == "oldest":
        query = query.order_by(Deck.created_at.asc())
    elif sort_by == "title_asc":
        query = query.order_by(Deck.title.asc())
    elif sort_by == "title_desc":
        query = query.order_by(Deck.title.desc())
        
    total_count = len(session.exec(query).all())
    
    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)
    
    decks = session.exec(query).all()
    
    # метаданными страниц
    return {
        "items": decks,
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": (total_count + limit - 1) // limit if total_count > 0 else 1
    }

@app.get("/decks/{deck_id}/cards", response_model=List[Card])
def read_cards(deck_id: int, session: Session = Depends(get_session)):
    return session.exec(select(Card).where(Card.deck_id == deck_id)).all()

@app.post("/upload-pdf/")
async def upload_pdf(file: UploadFile = File(...), session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    try:
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Допускаются только PDF файлы!")
        
        file_bytes = await file.read()
        
        if len(file_bytes) > 10 * 1024 * 1024: # 10МБ
            raise HTTPException(status_code=400, detail="Файл слишком большой (макс 10 МБ)")

        # в S3
        file_key = upload_file_to_s3(file_bytes, file.filename)

        text = extract_text_from_pdf(file_bytes)
        cards_data = await generate_flashcards(text)
        
        if not cards_data:
            raise HTTPException(status_code=500, detail="AI error")
        
        # внешний API
        # картинку по названию файла без .pdf
        clean_title = file.filename.replace(".pdf", "")
        cover_url = await fetch_cover_image(clean_title)

        # Сохраняем колоду с привязкой ключа S3 и Обложки от внешнего API
        new_deck = Deck(
            title=clean_title, 
            user_id=current_user.id, 
            file_key=file_key,
            cover_url=cover_url
        )
        session.add(new_deck)
        session.commit()
        session.refresh(new_deck)
        
        for item in cards_data:
            new_card = Card(front=item.get("question", "???"), back=item.get("answer", "???"), deck_id=new_deck.id)
            session.add(new_card)
        session.commit()
        
        return {"status": "success", "deck_id": new_deck.id}

    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/decks/{deck_id}")
def delete_deck(deck_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    deck = session.get(Deck, deck_id)
    if not deck: raise HTTPException(status_code=404, detail="Deck not found")
    if current_user.role != UserRole.admin and deck.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if deck.file_key:
        delete_file_from_s3(deck.file_key)
    
    statement = delete(Card).where(Card.deck_id == deck_id)
    session.exec(statement)
    session.delete(deck)
    session.commit()
    return {"status": "deleted"}

@app.get("/decks/{deck_id}/file")
def get_deck_file(deck_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    deck = session.get(Deck, deck_id)
    if not deck: 
        raise HTTPException(status_code=404, detail="Deck not found")
    
    if current_user.role != UserRole.admin and deck.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    if not deck.file_key:
        raise HTTPException(status_code=404, detail="У этой колоды нет прикрепленного файла")
        
    url = generate_presigned_url(deck.file_key)
    return {"download_url": url}

@app.get("/robots.txt")
def get_robots_txt():
    robots_content = """User-agent: *
Disallow: /admin/
Disallow: /api/
Allow: /

Sitemap: http://localhost:8000/sitemap.xml
"""
    return Response(content=robots_content, media_type="text/plain")


@app.get("/sitemap.xml")
def get_sitemap_xml(session: Session = Depends(get_session)):
    """Динамическая карта сайта (Пункт 3.1)"""
    # все колоды, чтобы добавить их в карту сайта
    decks = session.exec(select(Deck)).all()
    
    # XML
    xml_urls = ""
    for deck in decks:
        xml_urls += f"""
  <url>
    <loc>http://localhost:5173/study/{deck.id}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>"""

    sitemap_content = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>http://localhost:5173/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>http://localhost:5173/dashboard</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>{xml_urls}
</urlset>"""
    
    return Response(content=sitemap_content, media_type="application/xml")