import os
import json
import re
import httpx
import asyncio
import random

# Docker -> Windows
LLM_URL = os.getenv("LLM_URL", "http://host.docker.internal:11434/api/generate")
MODEL = "mistral"

async def generate_flashcards(text: str, retries=1):
    print(f"--- [AI START] Текст: {len(text)} символов. Ждем ответа... ---")
    
    try:
        result = await call_llm_once(text)
        if result:
            return result
    except Exception as e:
        print(f" Ошибка реальной AI: {e}")
        print(" Переключаюсь на ЗАПАСНОЙ вариант (Mock Data)...")
    
    await asyncio.sleep(2) 
    
    return [
        {"question": "О чем этот документ?", "answer": "Это автоматическая заглушка, так как AI думал слишком долго."},
        {"question": "Работает ли удаление?", "answer": "Теперь должно работать!"},
        {"question": "Что такое Python?", "answer": "Мощный язык программирования."},
        {"question": "Кто создал Python?", "answer": "Гвидо ван Россум."},
        {"question": "Год создания?", "answer": "1991 год."}
    ]

async def call_llm_once(text: str):
    prompt = f"""
    Проанализируй текст и создай список карточек "вопрос-ответ".
    Верни ТОЛЬКО валидный JSON массив.
    Формат: [{{"question": "Вопрос", "answer": "Ответ"}}]
    Язык: Русский.
    Никакого Markdown.
    
    ТЕКСТ:
    {text[:2000]}
    """

    async with httpx.AsyncClient(timeout=100.0) as client:
        response = await client.post(
            LLM_URL,
            json={
                "model": MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"temperature": 0.1}
            },
        )
    
    data = response.json()
    raw_response = data.get("response", "")
    print("LLM RAW (первые 100 символов):", raw_response[:100])
    
    return safe_parse_json(raw_response)

def safe_parse_json(text: str):
    text = text.strip()
    text = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
    text = text.replace("```json", "").replace("```", "")
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if not match: return []
    try: return json.loads(match.group())
    except: return []