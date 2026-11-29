"""
FastAPI AI Routes — Cribble 2.0
All endpoints accept user-supplied API keys via body or x-ai-api-key header.
"""
from __future__ import annotations

from typing import Any, Optional
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from crews.design_crew import _call_provider_direct, _extract_json, run_design_crew

router = APIRouter(prefix="/api/ai", tags=["AI Studio"])


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    provider: str = "gemini"
    model: Optional[str] = None
    api_key: Optional[str] = None
    custom_endpoint: Optional[str] = None
    context: Optional[str] = None


class DesignCrewRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    provider: str = "gemini"
    model: Optional[str] = None
    api_key: Optional[str] = None
    custom_endpoint: Optional[str] = None
    canvas_width: int = 1200
    canvas_height: int = 800
    style_bias: str = ""


class ColorSuggestRequest(BaseModel):
    theme: str = Field(..., min_length=1)
    provider: str = "gemini"
    model: Optional[str] = None
    api_key: Optional[str] = None


def _resolve_key(body_key: Optional[str], header_key: Optional[str], provider: str) -> str:
    key = (body_key or header_key or "").strip()
    if not key and provider != "local":
        raise HTTPException(
            status_code=400,
            detail="Missing API key. Add your own Gemini, OpenAI, or Claude key in Settings -> AI Providers.",
        )
    return key


@router.post("/generate")
async def generate_text(
    req: GenerateRequest,
    x_ai_api_key: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    key = _resolve_key(req.api_key, x_ai_api_key, req.provider)
    full_prompt = f"{req.context}\n\nUser request: {req.prompt}".strip() if req.context else req.prompt
    try:
        text = _call_provider_direct(
            full_prompt,
            provider=req.provider,
            api_key=key,
            model=req.model,
            custom_endpoint=req.custom_endpoint,
        )
        return {"text": text, "provider": req.provider}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/design-crew")
async def execute_design_crew(
    req: DesignCrewRequest,
    x_ai_api_key: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    key = _resolve_key(req.api_key, x_ai_api_key, req.provider)
    try:
        return run_design_crew(
            prompt=req.prompt,
            api_key=key,
            provider=req.provider,
            model=req.model,
            canvas_width=req.canvas_width,
            canvas_height=req.canvas_height,
            custom_endpoint=req.custom_endpoint,
            style_bias=req.style_bias,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/suggest-colors")
async def suggest_colors(
    req: ColorSuggestRequest,
    x_ai_api_key: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    key = _resolve_key(req.api_key, x_ai_api_key, req.provider)
    prompt = (
        f'Generate a cohesive 5-color palette for theme "{req.theme}". '
        'Return ONLY JSON: {"name": "...", "palette": ["#hex1","#hex2","#hex3","#hex4","#hex5"], "rationale": "..."}'
    )
    try:
        raw = _call_provider_direct(prompt, provider=req.provider, api_key=key, model=req.model)
        return _extract_json(raw)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/suggest-layout")
async def suggest_layout(
    req: GenerateRequest,
    x_ai_api_key: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    key = _resolve_key(req.api_key, x_ai_api_key, req.provider)
    prompt = f"Review this canvas layout context and propose 4 concrete improvements:\n{req.context or ''}\nGoal: {req.prompt}"
    try:
        text = _call_provider_direct(prompt, provider=req.provider, api_key=key, model=req.model)
        return {"suggestions": text}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/photo-enhance")
async def photo_enhance(
    req: GenerateRequest,
    x_ai_api_key: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    key = _resolve_key(req.api_key, x_ai_api_key, req.provider)
    prompt = (
        f'Suggest photo filter parameters for mood: "{req.prompt}". Return ONLY JSON with numeric keys: '
        '{"brightness":100,"contrast":100,"saturation":100,"temperature":0,"vignette":0,"sepia":0,"grayscale":0}'
    )
    try:
        raw = _call_provider_direct(prompt, provider=req.provider, api_key=key, model=req.model)
        return _extract_json(raw)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
