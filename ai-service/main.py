"""
Cribble 2.0 — Python FastAPI + CrewAI Multi-Agent AI Service
"""
from __future__ import annotations

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.ai_routes import router as ai_router

load_dotenv()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    print("🤖 Cribble AI CrewAI Service starting on port", os.getenv("PORT", "8000"))
    yield
    print("🤖 Cribble AI CrewAI Service shutting down...")


app = FastAPI(
    title="Cribble AI Service (FastAPI + CrewAI)",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("CORS_ORIGIN", "*"), "http://localhost:3000", "http://localhost:4000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "cribble-crewai-service", "version": "2.0.0"}
