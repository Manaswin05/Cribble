"""
CrewAI Design Agents — Cribble 2.0
Four specialized agents that collaborate sequentially on design briefs,
respecting user-supplied API keys, providers, and customizable agent weights.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Optional


@dataclass
class AgentProfile:
    name: str
    role: str
    goal: str
    backstory: str


AGENT_PROFILES: dict[str, AgentProfile] = {
    "director": AgentProfile(
        name="DesignDirector",
        role="Creative Design Director",
        goal="Synthesize the user's creative brief into an actionable visual concept, mood, and composition plan.",
        backstory="Award-winning art director specializing in modern brand systems, posters, and social design.",
    ),
    "color": AgentProfile(
        name="ColorExpert",
        role="Color Theory & Palette Strategist",
        goal="Select harmonious hex color palettes with strong contrast ratios and accessibility.",
        backstory="Color scientist who builds WCAG-aware brand palettes across digital and print surfaces.",
    ),
    "layout": AgentProfile(
        name="LayoutArchitect",
        role="Spatial Layout & Hierarchy Architect",
        goal="Translate creative ideas into exact x/y/width/height CanvasElement JSON primitives.",
        backstory="Systems designer skilled in grids, visual hierarchy, whitespace balance, and vector shapes.",
    ),
    "copy": AgentProfile(
        name="ContentWriter",
        role="Creative Copywriter & Typography Lead",
        goal="Craft punchy headlines, subheadings, and calls to action that fit the visual layout.",
        backstory="Brand copywriter specializing in concise, high-impact visual headlines.",
    ),
}


def build_crewai_agents(llm: Optional[Any] = None, custom_backstory_note: str = "") -> dict[str, Any]:
    """Build live CrewAI Agent instances when crewai is installed."""
    from crewai import Agent  # type: ignore

    agents: dict[str, Any] = {}
    for key, profile in AGENT_PROFILES.items():
        backstory = f"{profile.backstory} {custom_backstory_note}".strip()
        kwargs: dict[str, Any] = {
            "role": profile.role,
            "goal": profile.goal,
            "backstory": backstory,
            "verbose": False,
            "allow_delegation": False,
        }
        if llm is not None:
            kwargs["llm"] = llm
        agents[key] = Agent(**kwargs)
    return agents
