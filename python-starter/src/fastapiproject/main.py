import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers.auth_router import router as auth_router
from .routers.forum_router import router as forum_router
from .routers.message_router import router as message_router
from .routers.meta_router import router as meta_router
from .routers.onboarding_router import router as onboarding_router
from .routers.pal_router import router as pal_router
from .routers.phone_demo_router import router as phone_demo_router
from .routers.post_router import router as post_router
from .routers.user_router import router as user_router

# Single Vercel Services project. The /api prefix lets Vercel route API requests
# to this service while keeping all other paths on the React frontend.
app = FastAPI(
    title="Soul Space",
    description="Simple loneliness app for youth + elderly. Rough local people, forums, pen/email pals.",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(meta_router)
app.include_router(auth_router)
app.include_router(user_router)
app.include_router(onboarding_router)
app.include_router(forum_router)
app.include_router(post_router)
app.include_router(pal_router)
app.include_router(message_router)
app.include_router(phone_demo_router)
