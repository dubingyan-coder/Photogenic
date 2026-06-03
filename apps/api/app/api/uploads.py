from fastapi import APIRouter, File, UploadFile

from app.core.responses import ApiResponse, ok
from app.schemas.upload import UploadResponse
from app.services.upload_service import validate_and_mock_upload

router = APIRouter()


@router.post("/images", response_model=ApiResponse[UploadResponse])
async def upload_image(file: UploadFile = File(...)) -> ApiResponse[UploadResponse]:
    return ok(await validate_and_mock_upload(file))
