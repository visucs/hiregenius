const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const jobsRepository = require('../jobs/jobs.repository');
const assessmentsRepository = require('./assessments.repository');

class AssessmentsService {
  async generateWithAdkAgent(recruiterId, jobId, options = {}) {
    const job = await jobsRepository.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    if (Number(job.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not own this job posting');
    }

    const aiUrl = `${env.AI_ML_SERVICE_URL.replace(/\/+$/, '')}/api/assessments/agent/generate`;
    const body = {
      job_id: String(job.id),
      recruiter_id: String(recruiterId),
      title: job.title,
      company: job.company || '',
      job_code: job.job_code || null,
      job_type: job.job_type || 'Full-time',
      experience: job.experience || '',
      skills: Array.isArray(job.skills) ? job.skills : [],
      description: job.description || '',
      eligibility: job.eligibility || null,
      hiring_process: job.hiring_process || null,
      difficulty: (options.difficulty || 'MEDIUM').toUpperCase(),
      question_count: Number(options.question_count || 10),
      question_types: Array.isArray(options.question_types) && options.question_types.length > 0
        ? options.question_types
        : ['MCQ', 'CODING', 'DESCRIPTIVE'],
      save_draft: true,
    };

    let response;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), env.AI_ML_SERVICE_TIMEOUT_MS || 65000);
      response = await fetch(aiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Key': env.AI_ML_SERVICE_INTERNAL_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timeout);
    } catch (err) {
      throw ApiError.badGateway(`AI/ML ADK Agent unreachable: ${err.message}`);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw ApiError.badGateway(`AI/ML ADK Agent error (${response.status}): ${text}`);
    }

    const aiData = await response.json();
    const assessment = aiData.assessment || {};

    const saved = await assessmentsRepository.create({
      job_id: job.id,
      recruiter_id: recruiterId,
      title: assessment.title || `${job.title} Assessment`,
      difficulty: assessment.difficulty || body.difficulty,
      duration_minutes: assessment.duration_minutes || 40,
      total_marks: assessment.total_marks || 50,
      passing_percentage: assessment.passing_percentage || 60,
      status: 'DRAFT',
      sections_json: assessment.sections || [],
      questions_json: assessment.questions || [],
      agent_meta_json: {
        agent: aiData.agent,
        model: aiData.model,
        tools_used: aiData.tools_used || [],
      },
    });

    return saved;
  }

  async getAssessmentsForJob(recruiterId, jobId) {
    const job = await jobsRepository.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    if (Number(job.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not own this job posting');
    }
    return assessmentsRepository.findByJobId(jobId);
  }

  async updateStatus(recruiterId, assessmentId, status) {
    const existing = await assessmentsRepository.findById(assessmentId);
    if (!existing) {
      throw ApiError.notFound('Assessment not found');
    }
    if (Number(existing.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not own this assessment');
    }
    if (!['DRAFT', 'PUBLISHED'].includes(status)) {
      throw ApiError.badRequest('Status must be DRAFT or PUBLISHED');
    }
    return assessmentsRepository.updateStatus(assessmentId, status);
  }

  async deleteAssessment(recruiterId, assessmentId) {
    const existing = await assessmentsRepository.findById(assessmentId);
    if (!existing) {
      throw ApiError.notFound('Assessment not found');
    }
    if (Number(existing.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not own this assessment');
    }
    return assessmentsRepository.deleteById(assessmentId);
  }
}

module.exports = new AssessmentsService();
