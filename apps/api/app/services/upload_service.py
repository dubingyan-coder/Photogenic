from uuid import uuid4

from fastapi import UploadFile

from app.core.errors import AppError
from app.schemas.upload import UploadResponse

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


async def validate_and_mock_upload(file: UploadFile) -> UploadResponse:
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise AppError(code="unsupported_file_type", message="仅支持 JPG、PNG 或 WebP 图片", status_code=400)

    content = await file.read()
    size = len(content)
    if size > MAX_UPLOAD_BYTES:
        raise AppError(code="file_too_large", message="图片大小不能超过 5MB", status_code=400)

    upload_id = str(uuid4())
    return UploadResponse(
        id=upload_id,
        filename=file.filename or f"{upload_id}.jpg",
        content_type=file.content_type,
        size=size,
        url=f"/mock-uploads/{upload_id}",
    )
