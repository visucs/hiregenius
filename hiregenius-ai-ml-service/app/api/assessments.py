import logging
from fastapi import APIRouter, Depends, HTTPException, status

from app.agents.assessment_adk_agent import run_assessment_adk_agent
from app.api.auth import verify_internal_key
from app.db.mongodb import mongo_manager
from app.models.assessment import (
    GenerateAssessmentAgentRequest,
    GenerateAssessmentAgentResponse,
)

logger = logging.getLogger("hiregenius.ai_ml_service.api.assessments")

router = APIRouter(
    prefix="/api/assessments",
    tags=["Recruiter Assessment ADK Agent"],
)


@router.post(
    "/agent/generate",
    response_model=GenerateAssessmentAgentResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate a role-specific assessment using Google ADK Agent",
)
async def generate_assessment_with_adk(
    request: GenerateAssessmentAgentRequest,
    _internal_key: str = Depends(verify_internal_key),
) -> GenerateAssessmentAgentResponse:
    logger.info(
        f"[AssessmentsAPI] Running Google ADK Assessment Agent for job='{request.title}' (questions={request.question_count})"
    )
    try:
        result = await run_assessment_adk_agent(request.model_dump())
        return GenerateAssessmentAgentResponse(**result)
    except Exception as exc:
        logger.exception(f"[AssessmentsAPI] ADK agent error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate assessment via Google ADK agent: {exc}",
        ) from exc


@router.get(
    "/drafts/{job_id}",
    status_code=status.HTTP_200_OK,
    summary="List saved assessment drafts for a job",
)
async def list_assessment_drafts(
    job_id: str,
    _internal_key: str = Depends(verify_internal_key),
):
    db = mongo_manager.db
    if db is None:
        return {"drafts": []}
    cursor = db["assessment_drafts"].find({"job_id": str(job_id)}, {"_id": 0}).sort("created_at", -1)
    drafts = await cursor.to_list(length=20)
    return {"drafts": drafts}
