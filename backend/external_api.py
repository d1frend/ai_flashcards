import os
import httpx
import asyncio

PIXABAY_API_KEY = os.getenv("PIXABAY_API_KEY")

async def fetch_cover_image(query: str, retries: int = 3, timeout: float = 5.0) -> str | None:
    print(f"--- [PIXABAY START] Ищем картинку по запросу: '{query}' ---")
    
    if not PIXABAY_API_KEY:
        print("⚠️ PIXABAY_API_KEY не настроен. Обложки загружаться не будут.")
        return None

    url = "https://pixabay.com/api/"
    params = {
        "key": PIXABAY_API_KEY,
        "q": query,
        "image_type": "photo",
        "orientation": "horizontal",
        "per_page": 3,
        "lang": "ru" # на русском
    }

    for attempt in range(retries):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.get(url, params=params)
                
                if response.status_code == 429:
                    print(f"--- [PIXABAY] Слишком много запросов (429). Попытка {attempt + 1}")
                    await asyncio.sleep(2)
                    continue
                
                response.raise_for_status()
                data = response.json()
                
                hits = data.get("hits", [])
                print(f"--- [PIXABAY SUCCESS] Найдено картинок: {len(hits)} ---")

                if len(hits) > 0:
                    image_url = hits[0].get("webformatURL")
                    print(f"--- [PIXABAY] Выбрана картинка: {image_url} ---")
                    return image_url
                else:
                    print("---[PIXABAY] По запросу ничего не найдено! ---")
                    return None 

        except Exception as e:
            print(f"--- [PIXABAY ERROR] Ошибка (попытка {attempt + 1}/{retries}): {e} ---")
            if attempt < retries - 1:
                await asyncio.sleep(1)
            else:
                print("❌ Внешний API полностью недоступен.")
                return None
                
    return None