"""
CrewAI Design Crew — Cribble 2.0
Runs the 4-agent sequential creative pipeline (DesignDirector -> ColorExpert
-> LayoutArchitect -> ContentWriter) using the user's chosen API key/provider.
Includes a clean direct-LLM structured fallback when CrewAI runtime is omitted.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any, Optional

from agents.design_agent import build_crewai_agents


def _extract_json(raw: str) -> dict[str, Any]:
    """Extract JSON block from model output safely."""
    match = re.search(r"\{[\s\S]*\}", raw)
    if not match:
        return {"raw": raw, "elements": [], "palette": ["#6C5CE7", "#00CEC9", "#0F1117", "#FFFFFF"]}
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return {"raw": raw, "elements": [], "palette": ["#6C5CE7", "#00CEC9", "#0F1117", "#FFFFFF"]}


def _call_provider_direct(
    prompt: str,
    provider: str,
    api_key: str,
    model: Optional[str] = None,
    custom_endpoint: Optional[str] = None,
) -> str:
    """Invoke Gemini, OpenAI, Anthropic, or Custom OpenAI-compatible API directly."""
    if provider == "gemini":
        import google.generativeai as genai  # type: ignore

        genai.configure(api_key=api_key)
        m = genai.GenerativeModel(model or "gemini-2.0-flash")
        resp = m.generate_content(prompt)
        return resp.text or ""

    if provider == "openai" or provider == "local":
        from openai import OpenAI  # type: ignore

        client_kwargs: dict[str, Any] = {"api_key": api_key or "ollama"}
        if custom_endpoint:
            client_kwargs["base_url"] = custom_endpoint
        client = OpenAI(**client_kwargs)
        completion = client.chat.completions.create(
            model=model or ("llama3.2" if provider == "local" else "gpt-4o-mini"),
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
        )
        return completion.choices[0].message.content or ""

    if provider == "anthropic":
        import httpx  # type: ignore

        res = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": model or "claude-sonnet-4-20250514",
                "max_tokens": 1800,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=45.0,
        )
        res.raise_for_status()
        data = res.json()
        return data.get("content", [{}])[0].get("text", "")

    raise ValueError(f"Unsupported provider: {provider}")


def run_design_crew(
    prompt: str,
    api_key: str,
    provider: str = "gemini",
    model: Optional[str] = None,
    canvas_width: int = 1200,
    canvas_height: int = 800,
    custom_endpoint: Optional[str] = None,
    style_bias: str = "",
) -> dict[str, Any]:
    """
    Execute the 4-agent CrewAI pipeline to produce canvas elements + color palette + copy.
    Falls back cleanly to structured multi-role synthesis if CrewAI LLM connector is unavailable.
    """
    if not api_key and provider != "local":
        raise ValueError("API key is required. Configure your own key in Settings -> AI Providers.")

    # Attempt native CrewAI multi-agent execution
    try:
        from crewai import Crew, LLM, Process, Task  # type: ignore

        model_id = model or (
            "gemini/gemini-2.0-flash" if provider == "gemini"
            else "gpt-4o-mini" if provider == "openai"
            else "anthropic/claude-sonnet-4-20250514"
        )
        if provider == "gemini" and not model_id.startswith("gemini/"):
            model_id = f"gemini/{model_id}"
        if provider == "anthropic" and not model_id.startswith("anthropic/"):
            model_id = f"anthropic/{model_id}"

        llm = LLM(model=model_id, api_key=api_key or "ollama", base_url=custom_endpoint or None)
        agents = build_crewai_agents(llm=llm, custom_backstory_note=style_bias)

        t1 = Task(
            description=f"Analyze creative brief: '{prompt}'. Define visual mood, target style, and focal hierarchy.",
            expected_output="Concise creative brief summary with style and focal points.",
            agent=agents["director"],
        )
        t2 = Task(
            description=f"Based on the concept, pick 5 harmonious hex colors (background, surface, primary, accent, text).",
            expected_output="JSON object with hex colors array and color roles.",
            agent=agents["color"],
            context=[t1],
        )
        t3 = Task(
            description=f"Write crisp headline, subtitle, and CTA label for: '{prompt}'.",
            expected_output="Headline, subtitle, and CTA copy.",
            agent=agents["copy"],
            context=[t1],
        )
        t4 = Task(
            description=(
                f"Assemble a {canvas_width}x{canvas_height} Canva-style design as STRICT JSON ONLY with keys: "
                "backgroundColor (hex), palette (array of 5 hex strings), summary (string), and elements (array of 4-7 items "
                "each with type in ['rect','circle','triangle','text'], name, x, y, width, height, fill, borderRadius, opacity, text, fontSize, fontWeight)."
            ),
            expected_output="Valid JSON object matching the canvas schema.",
            agent=agents["layout"],
            context=[t1, t2, t3],
        )

        crew = Crew(
            agents=[agents["director"], agents["color"], agents["copy"], agents["layout"]],
            tasks=[t1, t2, t3, t4],
            process=Process.sequential,
            verbose=False,
        )
        result = crew.kickoff()
        parsed = _extract_json(str(result))
        parsed["engine"] = "crewai-4-agent"
        return parsed

    except Exception:
        # Structured multi-role direct provider fallback (fast & reliable)
        synthesis_prompt = f"""
You are a 4-agent Creative Studio Crew (DesignDirector, ColorExpert, ContentWriter, LayoutArchitect).
Brief: "{prompt}"
Style preference: "{style_bias or 'modern minimalist studio'}"
Canvas size: {canvas_width}x{canvas_height}.

Return ONLY valid JSON with:
{{
  "summary": "2-sentence design rationale",
  "backgroundColor": "#hex",
  "palette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "elements": [
    {{
      "type": "rect" | "circle" | "triangle" | "text",
      "name": "string",
      "x": number,
      "y": number,
      "width": number,
      "height": number,
      "fill": "#hex",
      "borderRadius": number,
      "opacity": number,
      "text": "optional for text elements",
      "fontSize": number,
      "fontWeight": "400" | "600" | "700" | "800"
    }}
  ]
}}
"""
        raw = _call_provider_direct(
            synthesis_prompt,
            provider=provider,
            api_key=api_key,
            model=model,
            custom_endpoint=custom_endpoint,
        )
        parsed = _extract_json(raw)
        parsed["engine"] = f"direct-{provider}"
        return parsed
