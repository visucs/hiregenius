from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class GenerateAssessmentAgentRequest(BaseModel):
    job_id: Optional[str] = None
    recruiter_id: Optional[str] = "recruiter"
    title: str = Field(..., min_length=2)
    company: Optional[str] = ""
    job_code: Optional[str] = None
    job_type: Optional[str] = "Full-time"
    experience: Optional[str] = ""
    skills: List[str] = Field(default_factory=list)
    description: str = ""
    eligibility: Optional[Dict[str, Any]] = None
    hiring_process: Optional[List[Dict[str, Any]]] = None
    difficulty: str = "MEDIUM"
    question_count: int = Field(default=10, ge=3, le=30)
    question_types: List[str] = Field(default_factory=lambda: ["MCQ", "CODING", "DESCRIPTIVE"])
    save_draft: bool = True


class GenerateAssessmentAgentResponse(BaseModel):
    agent: str
    model: str
    tools_used: List[str] = Field(default_factory=list)
    assessment: Dict[str, Any]
