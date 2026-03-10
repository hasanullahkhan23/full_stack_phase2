import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.routers.auth import router as auth_router
from app.routers.tasks import router as tasks_router

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Todo API",
    description="FastAPI backend for the Todo application",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — must be registered before routers
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global exception handlers — HTTP exceptions pass through unchanged
@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    if isinstance(exc, HTTPException):
        raise exc
    logger.error("Unhandled exception on %s %s: %s", request.method, request.url, exc, exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Service temporarily unavailable."},
    )


# Routers
app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(tasks_router, prefix="/api", tags=["Tasks"])


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}
