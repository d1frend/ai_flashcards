import os
import boto3
from botocore.exceptions import ClientError
from fastapi import HTTPException

# из переменных окружения
AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "admin_s3")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "supersecretpassword_s3")
S3_ENDPOINT_URL = os.getenv("S3_ENDPOINT_URL", "http://localhost:9000")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME", "flashcards-pdfs")

s3_client = boto3.client(
    "s3",
    endpoint_url=S3_ENDPOINT_URL,
    aws_access_key_id=AWS_ACCESS_KEY_ID,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    region_name="us-east-1"
)

def init_s3_bucket():
    """Создает корзину (bucket) при старте сервера, если её нет"""
    try:
        s3_client.head_bucket(Bucket=S3_BUCKET_NAME)
    except ClientError:
        s3_client.create_bucket(Bucket=S3_BUCKET_NAME)
        print(f"Bucket '{S3_BUCKET_NAME}' created successfully.")

def upload_file_to_s3(file_bytes: bytes, file_name: str) -> str:
    import uuid
    unique_file_key = f"{uuid.uuid4()}_{file_name}"
    
    try:
        s3_client.put_object(
            Bucket=S3_BUCKET_NAME,
            Key=unique_file_key,
            Body=file_bytes,
            ContentType="application/pdf"
        )
        return unique_file_key
    except Exception as e:
        print(f"S3 Upload Error: {e}")
        raise HTTPException(status_code=500, detail="Ошибка загрузки файла в S3")

def delete_file_from_s3(file_key: str):
    """Удаляет файл из S3"""
    try:
        s3_client.delete_object(Bucket=S3_BUCKET_NAME, Key=file_key)
    except Exception as e:
        print(f"S3 Delete Error: {e}")

def generate_presigned_url(file_key: str, expiration=3600) -> str:
    """Создает временную безопасную ссылку на скачивание"""
    try:
        response = s3_client.generate_presigned_url(
            'get_object',
            Params={'Bucket': S3_BUCKET_NAME, 'Key': file_key},
            ExpiresIn=expiration
        )
        
        if "http://minio:9000" in response:
            response = response.replace("http://minio:9000", "http://localhost:9000")
            
        return response
    except Exception as e:
        print(f"S3 Presigned URL Error: {e}")
        return None