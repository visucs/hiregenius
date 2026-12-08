const ApiResponse = require('../../utils/ApiResponse');
const assessmentsService = require('./assessments.service');

class AssessmentsController {
  async generateForJob(req, res, next) {
    try {
      const saved = await assessmentsService.generateWithAdkAgent(
        req.user.userId,
        req.params.jobId,
        req.body || {},
      );
      return ApiResponse.created(res, saved, 'Assessment generated via Google ADK Agent');
    } catch (err) {
      return next(err);
    }
  }

  async listForJob(req, res, next) {
    try {
      const list = await assessmentsService.getAssessmentsForJob(req.user.userId, req.params.jobId);
      return ApiResponse.success(res, { assessments: list }, 'Assessments retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const updated = await assessmentsService.updateStatus(
        req.user.userId,
        req.params.id,
        req.body?.status,
      );
      return ApiResponse.success(res, updated, 'Assessment status updated');
    } catch (err) {
      return next(err);
    }
  }

  async deleteAssessment(req, res, next) {
    try {
      await assessmentsService.deleteAssessment(req.user.userId, req.params.id);
      return ApiResponse.success(res, null, 'Assessment deleted');
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new AssessmentsController();
