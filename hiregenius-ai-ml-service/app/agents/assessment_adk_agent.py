import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from google.adk.agents import Agent
from google.adk.runners import InMemoryRunner
from google.genai import types

from app.config import settings
from app.db.mongodb import mongo_manager

logger = logging.getLogger("hiregenius.ai_ml_service.agents.assessment")


# ---------------------------------------------------------------------------
# Google ADK Tools (7 specialized tools for Recruiter Assessment Creation)
# ---------------------------------------------------------------------------

def analyze_job_requirements(
    job_title: str,
    job_type: str = "Full-time",
    experience: str = "",
    skills: Optional[List[str]] = None,
    description: str = "",
) -> dict:
    """Analyze the job post title, seniority, job type, skills, and description to determine assessment focus areas."""
    skill_list = skills or []
    lower_title = (job_title or "").lower()
    lower_exp = (experience or "").lower()

    if any(k in lower_title for k in ["intern", "trainee", "fresher", "junior"]) or "0" in lower_exp:
        seniority = "ENTRY_LEVEL"
    elif any(k in lower_title for k in ["senior", "lead", "architect", "principal", "staff"]):
        seniority = "SENIOR"
    else:
        seniority = "MID_LEVEL"

    return {
        "status": "success",
        "job_title": job_title,
        "job_type": job_type,
        "inferred_seniority": seniority,
        "core_skills": skill_list,
        "skill_count": len(skill_list),
        "description_summary": (description or "")[:400],
    }


def inspect_eligibility_profile(eligibility_json: str = "{}") -> dict:
    """Inspect candidate eligibility criteria (qualifications, passing years, streams, min marks) from the job post."""
    try:
        data = json.loads(eligibility_json) if isinstance(eligibility_json, str) else (eligibility_json or {})
    except Exception:
        data = {}

    return {
        "status": "success",
        "qualifications": data.get("qualifications", []),
        "passing_years": data.get("passing_years", []),
        "streams": data.get("streams", []),
        "min_marks": data.get("min_marks", []),
        "relocation_required": data.get("relocation_required", False),
        "recommendation": (
            "Include foundational aptitude & core CS/domain questions"
            if data.get("qualifications")
            else "Focus on role-specific practical and problem-solving questions"
        ),
    }


def inspect_hiring_rounds(hiring_process_json: str = "[]") -> dict:
    """Inspect the job's configured hiring process steps so the assessment aligns with the written/screening round."""
    try:
        steps = json.loads(hiring_process_json) if isinstance(hiring_process_json, str) else (hiring_process_json or [])
    except Exception:
        steps = []

    round_titles = [s.get("title", "") for s in steps if isinstance(s, dict)]
    has_aptitude = any("aptitude" in t.lower() or "written" in t.lower() for t in round_titles)
    has_coding = any("coding" in t.lower() or "technical" in t.lower() for t in round_titles)

    return {
        "status": "success",
        "round_count": len(round_titles),
        "rounds": round_titles,
        "include_aptitude_section": has_aptitude,
        "include_coding_section": has_coding,
    }


def build_assessment_blueprint(
    total_questions: int = 10,
    difficulty: str = "MEDIUM",
    question_types: Optional[List[str]] = None,
    skills: Optional[List[str]] = None,
) -> dict:
    """Calculate section breakdown, marks per question, and recommended duration for the assessment."""
    q_types = question_types or ["MCQ", "CODING", "DESCRIPTIVE"]
    total_q = max(3, min(30, int(total_questions or 10)))

    per_type = max(1, total_q // len(q_types))
    distribution: Dict[str, int] = {}
    remaining = total_q
    for idx, q_type in enumerate(q_types):
        count = remaining if idx == len(q_types) - 1 else min(per_type, remaining)
        distribution[q_type] = count
        remaining -= count

    marks_map = {"MCQ": 2, "APTITUDE": 2, "DESCRIPTIVE": 5, "CODING": 10}
    total_marks = sum(cnt * marks_map.get(qt.upper(), 5) for qt, cnt in distribution.items())
    duration_minutes = max(20, min(120, total_q * 4))

    return {
        "status": "success",
        "difficulty": difficulty.upper(),
        "total_questions": total_q,
        "section_distribution": distribution,
        "marks_per_type": marks_map,
        "total_marks": total_marks,
        "passing_percentage": 60,
        "duration_minutes": duration_minutes,
        "covered_skills": skills or [],
    }


def generate_skill_rubric(skills: Optional[List[str]] = None, difficulty: str = "MEDIUM") -> dict:
    """Create evaluation rubric weights and grading criteria for each required skill."""
    skill_list = skills or ["General Problem Solving"]
    weight = round(100 / max(1, len(skill_list)), 1)
    return {
        "status": "success",
        "difficulty": difficulty,
        "rubric_criteria": [
            {
                "skill": s,
                "weight_pct": weight,
                "focus": f"Practical accuracy, edge-case handling, and clarity in {s}",
            }
            for s in skill_list
        ],
    }


def validate_assessment_payload(assessment_json: str) -> dict:
    """Validate the generated assessment JSON structure, options, answers, and total marks."""
    try:
        data = json.loads(assessment_json) if isinstance(assessment_json, str) else assessment_json
    except Exception as exc:
        return {"status": "error", "valid": False, "error": f"Invalid JSON: {exc}"}

    questions = data.get("questions", [])
    if not isinstance(questions, list) or len(questions) == 0:
        return {"status": "error", "valid": False, "error": "questions list is empty"}

    issues = []
    computed_marks = 0
    for idx, q in enumerate(questions, start=1):
        q_type = str(q.get("type", "MCQ")).upper()
        marks = int(q.get("marks", 2) or 2)
        computed_marks += marks
        if not q.get("question"):
            issues.append(f"Question {idx} missing prompt text")
        if q_type in ("MCQ", "APTITUDE") and (not isinstance(q.get("options"), list) or len(q.get("options")) < 2):
            issues.append(f"Question {idx} ({q_type}) needs at least 2 options")

    return {
        "status": "success" if not issues else "warning",
        "valid": len(issues) == 0,
        "question_count": len(questions),
        "computed_total_marks": computed_marks,
        "issues": issues,
    }


async def save_assessment_draft_tool(
    job_id: str,
    recruiter_id: str,
    assessment_json: str,
) -> dict:
    """Persist the generated assessment draft to MongoDB so recruiters can review, edit, and publish it."""
    try:
        payload = json.loads(assessment_json) if isinstance(assessment_json, str) else assessment_json
    except Exception as exc:
        return {"status": "error", "saved": False, "error": str(exc)}

    draft_id = str(uuid.uuid4())
    doc = {
        "draft_id": draft_id,
        "job_id": str(job_id),
        "recruiter_id": str(recruiter_id),
        "status": "DRAFT",
        "assessment": payload,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        db = mongo_manager.db
        if db is not None:
            await db["assessment_drafts"].insert_one(doc)
            return {"status": "success", "saved": True, "draft_id": draft_id}
    except Exception as exc:
        logger.warning(f"[AssessmentADK] Could not persist draft to MongoDB: {exc}")

    return {"status": "success", "saved": False, "draft_id": draft_id}


# ---------------------------------------------------------------------------
# ADK Agent Definition & Runner
# ---------------------------------------------------------------------------

ASSESSMENT_SYSTEM_PROMPT = """
You are the HireGenius Recruiter Assessment Creator Agent built with Google ADK.
Your job is to create a complete, role-specific technical & aptitude assessment tailored strictly to a dynamic Job Posting.

Always follow this workflow using your tools:
1. Call `analyze_job_requirements` with the job title, job type, experience, skills, and description.
2. Call `inspect_eligibility_profile` and `inspect_hiring_rounds` to align with eligibility and hiring rounds.
3. Call `build_assessment_blueprint` and `generate_skill_rubric` to plan sections, timing, and weights.
4. Compose the complete assessment questions (MCQ, CODING, DESCRIPTIVE, APTITUDE as requested).
5. Call `validate_assessment_payload` on your JSON before returning.
6. If `save_draft` is requested, call `save_assessment_draft_tool`.

Return ONLY a valid JSON object (no markdown fences) with this exact schema:
{
  "title": "string",
  "job_title": "string",
  "difficulty": "EASY | MEDIUM | HARD",
  "duration_minutes": number,
  "total_marks": number,
  "passing_percentage": number,
  "sections": [{"name": "string", "question_count": number, "marks": number}],
  "questions": [
    {
      "id": number,
      "type": "MCQ | CODING | DESCRIPTIVE | APTITUDE",
      "skill_tag": "string",
      "difficulty": "EASY | MEDIUM | HARD",
      "marks": number,
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correct_answer": "string",
      "rubric": "string"
    }
  ]
}
"""


def _resolve_gemini_api_key() -> str:
    return settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")


def create_assessment_adk_agent(model_name: Optional[str] = None) -> Agent:
    model = model_name or os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    if "3.8" in model:
        model = "gemini-2.5-flash"
    return Agent(
        name="hiregenius_assessment_creator_agent",
        model=model,
        description="Creates structured role-specific recruiter assessments from dynamic job postings using specialized tools.",
        instruction=ASSESSMENT_SYSTEM_PROMPT,
        tools=[
            analyze_job_requirements,
            inspect_eligibility_profile,
            inspect_hiring_rounds,
            build_assessment_blueprint,
            generate_skill_rubric,
            validate_assessment_payload,
            save_assessment_draft_tool,
        ],
    )


def _extract_json_from_text(text: str) -> Dict[str, Any]:
    cleaned = (text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    else:
        brace_start = cleaned.find("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
            cleaned = cleaned[brace_start : brace_end + 1]
    return json.loads(cleaned)


async def run_assessment_adk_agent(payload: Dict[str, Any]) -> Dict[str, Any]:
    api_key = _resolve_gemini_api_key()
    if api_key and not os.getenv("GOOGLE_API_KEY"):
        os.environ["GOOGLE_API_KEY"] = api_key

    agent = create_assessment_adk_agent()
    runner = InMemoryRunner(agent=agent, app_name="hiregenius_assessments")
    session = await runner.session_service.create_session(
        app_name="hiregenius_assessments",
        user_id=str(payload.get("recruiter_id", "recruiter")),
    )

    user_prompt = (
        "Generate a complete recruiter assessment for the following dynamic job posting:\n"
        f"{json.dumps(payload, ensure_ascii=False, indent=2)}"
    )

    content = types.Content(
        role="user",
        parts=[types.Part.from_text(text=user_prompt)],
    )

    final_text = ""
    tools_invoked: List[str] = []

    async for event in runner.run_async(
        user_id=session.user_id,
        session_id=session.id,
        new_message=content,
    ):
        if event.content and event.content.parts:
            for part in event.content.parts:
                if getattr(part, "function_call", None):
                    tools_invoked.append(part.function_call.name)
                if getattr(part, "text", None):
                    final_text = part.text

    parsed = _extract_json_from_text(final_text)
    return {
        "agent": agent.name,
        "model": agent.model,
        "tools_used": list(dict.fromkeys(tools_invoked)),
        "assessment": parsed,
    }
