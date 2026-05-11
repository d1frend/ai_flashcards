def test_register_user_success(client):
    """Сценарий 1: Успешная регистрация нового пользователя"""
    response = client.post(
        "/register",
        json={"email": "newuser@example.com", "hashed_password": "password123"}
    )
    assert response.status_code == 200
    assert response.json() == {"message": "User created successfully"}


def test_register_duplicate_user(client):
    """Сценарий 2: Ошибка при регистрации (такой email уже есть)"""
    client.post("/register", json={"email": "duplicate@example.com", "hashed_password": "123"})
    
    response = client.post("/register", json={"email": "duplicate@example.com", "hashed_password": "456"})
    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"


def test_login_success(client):
    """Сценарий 3: Успешный вход и получение access и refresh токенов"""
    client.post("/register", json={"email": "login@example.com", "hashed_password": "secretpassword"})
    
    response = client.post(
        "/token",
        data={"username": "login@example.com", "password": "secretpassword"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client):
    """Сценарий 4: Ошибка входа (неверный пароль)"""
    client.post("/register", json={"email": "wrong@example.com", "hashed_password": "rightpassword"})
    
    response = client.post(
        "/token",
        data={"username": "wrong@example.com", "password": "WRONG"}
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Неверный email или пароль"


def test_login_nonexistent_user(client):
    """Сценарий 5: Ошибка входа (пользователя не существует)"""
    response = client.post(
        "/token",
        data={"username": "ghost@example.com", "password": "123"}
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Неверный email или пароль"


def test_access_protected_route_without_token(client):
    """Сценарий 6: Защита API. Попытка получить колоды без авторизации (401)"""
    response = client.get("/decks/")
    
    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


def test_access_protected_route_with_token(client):
    """Сценарий 7: Успешный доступ к API с правильным токеном"""
    client.post("/register", json={"email": "student@test.com", "hashed_password": "123"})
    login_res = client.post("/token", data={"username": "student@test.com", "password": "123"})
    
    token = login_res.json()["access_token"]
    
    response = client.get("/decks/", headers={"Authorization": f"Bearer {token}"})
    
    assert response.status_code == 200
    assert response.json()["items"] ==[]


def test_refresh_token_flow(client):
    """Сценарий 8: Проверка обновления сессии (Refresh Token)"""
    client.post("/register", json={"email": "refresh@test.com", "hashed_password": "123"})
    login_res = client.post("/token", data={"username": "refresh@test.com", "password": "123"})
    
    refresh_token = login_res.json()["refresh_token"]

    refresh_res = client.post("/refresh", json={"refresh_token": refresh_token})
    
    assert refresh_res.status_code == 200
    assert "access_token" in refresh_res.json()