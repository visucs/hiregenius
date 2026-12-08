const jobsService = require('./jobs.service');
const ApiResponse = require('../../utils/ApiResponse');

class JobsController {
  async createJob(req, res, next) {
    try {
      const job = await jobsService.createJob(req.user.userId, req.body);
      res.locals._dispatchPromise = job._dispatchPromise;
      return ApiResponse.created(res, job, 'Job created successfully');
    } catch (err) {
      return next(err);
    }
  }

  async getPublicJobs(req, res, next) {
    try {
      const result = await jobsService.getPublicJobs(req.query);
      return ApiResponse.success(res, result, 'Jobs retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }

  async getMyJobs(req, res, next) {
    try {
      const result = await jobsService.getMyJobs(req.user.userId, req.query);
      return ApiResponse.success(res, result, 'Recruiter jobs retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }

  async getJobById(req, res, next) {
    try {
      const job = await jobsService.getJobById(req.params.id);
      return ApiResponse.success(res, job, 'Job details retrieved successfully');
    } catch (err) {
      return next(err);
    }
  }

  async updateJob(req, res, next) {
    try {
      const updated = await jobsService.updateJob(req.params.id, req.user.userId, req.body);
      return ApiResponse.success(res, updated, 'Job updated successfully');
    } catch (err) {
      return next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const updated = await jobsService.updateJobStatus(
        req.params.id,
        req.user.userId,
        req.body.status,
      );
      return ApiResponse.success(res, updated, 'Job status updated successfully');
    } catch (err) {
      return next(err);
    }
  }

  async deleteJob(req, res, next) {
    try {
      await jobsService.deleteJob(req.params.id, req.user.userId);
      return ApiResponse.success(res, null, 'Job deleted successfully');
    } catch (err) {
      return next(err);
    }
  }

  async checkJobAts(req, res, next) {
    try {
      const jobId = req.params.jobId || req.params.id;
      const result = await jobsService.runJobAtsCheck(
        req.user.userId,
        jobId,
        req.file
      );
      return ApiResponse.success(res, result, 'Job ATS evaluation completed successfully', 200);
    } catch (err) {
      return next(err);
    }
  }

  async uploadDescriptionPdf(req, res, next) {
    try {
      const updated = await jobsService.attachDescriptionPdf(
        req.params.id,
        req.user.userId,
        req.file,
      );
      return ApiResponse.success(res, updated, 'Job description PDF uploaded successfully');
    } catch (err) {
      return next(err);
    }
  }

  async downloadDescriptionPdf(req, res, next) {
    try {
      const job = await jobsService.getJobById(req.params.id);
      if (!job.description_pdf_path) {
        return res.status(404).json({ status: 404, message: 'No description PDF attached to this job' });
      }
      const fs = require('fs');
      const path = require('path');
      const resolved = path.resolve(job.description_pdf_path);
      if (!fs.existsSync(resolved)) {
        return res.status(404).json({ status: 404, message: 'Description PDF file not found on server' });
      }
      const filename = job.description_pdf_name || `job-${job.id}-description.pdf`;
      return res.download(resolved, filename);
    } catch (err) {
      return next(err);
    }
  }

  async deleteDescriptionPdf(req, res, next) {
    try {
      const updated = await jobsService.removeDescriptionPdf(req.params.id, req.user.userId);
      return ApiResponse.success(res, updated, 'Job description PDF removed successfully');
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new JobsController();
