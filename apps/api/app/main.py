from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.health import router as health_router
from app.api.photo_goals import router as photo_goals_router
from app.api.places import router as places_router
from app.api.plan_contract import router as plan_contract_router
from app.api.plans import router as plans_router
from app.api.profiles import router as profiles_router
from app.api.tasks import router as tasks_router
from app.api.uploads import router as uploads_router
from app.api.wardrobe import router as wardrobe_router
from app.core.config import settings
from app.core.errors import (
    AppError,
    app_error_handler,
    unhandled_error_handler,
    validation_error_handler,
)
from app.core.middleware import RequestIdMiddleware

app = FastAPI(title="Photogenic API", version="0.1.0")

app.add_middleware(RequestIdMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(Exception, unhandled_error_handler)

app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(health_router, prefix="/health", tags=["health"])
app.include_router(plans_router, prefix="/plans", tags=["plans"])
app.include_router(places_router, prefix="/places", tags=["places"])
app.include_router(plan_contract_router, prefix="/plan-contract", tags=["plan-contract"])
app.include_router(photo_goals_router, prefix="/photo-goals", tags=["photo-goals"])
app.include_router(profiles_router, prefix="/profiles", tags=["profiles"])
app.include_router(tasks_router, prefix="/tasks", tags=["tasks"])
app.include_router(uploads_router, prefix="/uploads", tags=["uploads"])
app.include_router(wardrobe_router, prefix="/wardrobe", tags=["wardrobe"])
