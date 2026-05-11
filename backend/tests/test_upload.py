import pytest
from unittest.mock import AsyncMock, patch

def test_upload_pdf_mocked(client):
    """
    Сценарий: Загрузка PDF с мокированием S3, AI и Pixabay.
    Мы проверяем логику нашего кода, не трогая внешние сервисы.
    """
    client.post("/register", json={"email": "student@test.com", "hashed_password": "123"})
    login_res = client.post("/token", data={"username": "student@test.com", "password": "123"})
    token = login_res.json()["access_token"]
    
    headers = {"Authorization": f"Bearer {token}"}
    
    dummy_file = b"%PDF-1.4... fake pdf content"
    files = {"file": ("test_lecture.pdf", dummy_file, "application/pdf")}
    
    
    with patch("main.upload_file_to_s3", return_value="fake_s3_key_123"), \
         patch("main.extract_text_from_pdf", return_value="Очень длинная лекция про ИИ..."), \
         patch("main.generate_flashcards", new_callable=AsyncMock) as mock_ai, \
         patch("main.fetch_cover_image", new_callable=AsyncMock) as mock_pixabay:
         
        mock_ai.return_value =[{"question": "Тест?", "answer": "Да!"}]
        mock_pixabay.return_value = "http://fake-image.com/cat.jpg"
        
        response = client.post("/upload-pdf/", files=files, headers=headers)
        
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "deck_id" in data
    
    deck_id = data["deck_id"]
    get_res = client.get(f"/decks/", headers=headers)
    decks = get_res.json()["items"]
    
    assert len(decks) == 1
    assert decks[0]["title"] == "test_lecture"
    assert decks[0]["cover_url"] == "http://fake-image.com/cat.jpg"