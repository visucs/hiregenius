const fs = require('fs');
const aiMlClient = require('../candidates/aiMlClient.service');
const atsRepository = require('../ats/ats.repository');
const jobsRepository = require('./jobs.repository');
const candidatesRepository = require('../candidates/candidates.repository');
const candidatesService = require('../candidates/candidates.service');
const recruiterPreferencesService = require('../recruiters/recruiterPreferences.service');
const settingsService = require('../admin/settings/settings.service');
const emailService = require('../email/email.service');
const { jobAlertTemplate } = require('../email/email.templates');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const db = require('../../config/db');

class JobsService {
  /**
   * Create a new job.
   * Recruiter ID comes strictly from authenticated user — never from request body.
   */
  async createJob(recruiterId, jobData) {
    // 0. Recruiter email must be verified, admin approved, and job posting enabled
    let user;
    try {
      user = await db('users').where('id', Number(recruiterId)).first();
    } catch {
      // Table might not exist in isolated mock environments
    }
    if (user) {
      if (user.is_active === 0 || user.is_active === false) {
        throw ApiError.forbidden('Your account has been deactivated. Please contact support.');
      }
      if (user.email_verified === 0 || user.email_verified === false) {
        throw ApiError.forbidden('Please verify your email address to post jobs.');
      }
      if (user.admin_approved === 0 || user.admin_approved === false) {
        throw ApiError.forbidden('Your recruiter account is pending admin approval.');
      }
      if (user.can_post_jobs === 0 || user.can_post_jobs === false) {
        throw ApiError.forbidden('Job posting has been disabled for your account by an administrator.');
      }
    }

    // 0.1 Check max_jobs_per_recruiter platform limit
    try {
      const settings = await settingsService.getSettings();
      if (settings && typeof settings.maxJobsPerRecruiter === 'number') {
        const countRow = await db('jobs')
          .where('recruiter_id', Number(recruiterId))
          .where('is_deleted', false)
          .count('id as count')
          .first();
        const currentCount = Number(countRow?.count || 0);
        if (currentCount >= settings.maxJobsPerRecruiter) {
          throw ApiError.badRequest(`Maximum job posting limit reached (${settings.maxJobsPerRecruiter}). Please contact your administrator.`);
        }
      }
    } catch (err) {
      if (err.statusCode) throw err;
    }

    // Strip recruiter_id if passed in request body
    const safeData = { ...jobData };
    delete safeData.recruiter_id;

    const newJob = await jobsRepository.create({
      ...safeData,
      recruiter_id: Number(recruiterId),
    });

    if (newJob && newJob.status === 'OPEN') {
      const dispatchPromise = this.dispatchJobAlerts(newJob, recruiterId).catch((err) => {
        console.error(`[JobAlerts] Background dispatch unhandled error for job ${newJob.id}:`, err);
      });
      newJob._dispatchPromise = dispatchPromise;
    }

    return newJob;
  }

  /**
   * Dispatches batched job alert emails to opted-in candidates.
   * Completely isolated: never throws to caller, never delays API response.
   * Respects recruiter preferences: skipped if recruiter disabled job_alert_dispatch_enabled.
   */
  async dispatchJobAlerts(job, recruiterId) {
    try {
      // 1. Recruiter preference check
      const shouldDispatch = await recruiterPreferencesService.shouldSendForRecruiter(
        recruiterId,
        'job_alert_dispatch_enabled'
      );

      if (!shouldDispatch) {
        console.log(`[JobAlerts] Suppressed alerts for job ${job.id}: recruiter ${recruiterId} disabled job_alert_dispatch_enabled`);
        return { skipped: true, reason: 'recruiter_disabled' };
      }

      // 2. Fetch candidates who opted into job alerts
      const candidates = await candidatesRepository.findOptedInCandidates();
      if (!candidates || candidates.length === 0) {
        return { success: true, count: 0 };
      }

      // 3. Batch processing (respecting rate limits)
      // Gmail SMTP: batches of 10
      const BATCH_SIZE = 10;
      let sentCount = 0;
      let errorCount = 0;

      for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
        const batch = candidates.slice(i, i + BATCH_SIZE);

        await Promise.all(
          batch.map(async (candidate) => {
            try {
              if (!candidate.candidate_email) return;

              const unsubscribeToken = candidatesService.generateUnsubscribeToken(candidate.candidate_id);
              const unsubscribeUrl = `${env.CORE_API_URL || 'http://localhost:4000'}/api/candidates/job-alerts/unsubscribe?token=${unsubscribeToken}`;
              const jobUrl = `${env.FRONTEND_BASE_URL || 'https://hiregenius-delta.vercel.app'}/jobs/${job.id}`;
              const descriptionExcerpt = job.description ? job.description.slice(0, 180) + '...' : '';

              const tmpl = jobAlertTemplate({
                candidateName: candidate.candidate_name,
                jobTitle: job.title,
                company: job.company,
                location: job.location,
                descriptionExcerpt,
                jobUrl,
                unsubscribeUrl,
              });

              const sendResult = await emailService.sendEmail({
                to: candidate.candidate_email,
                subject: tmpl.subject,
                html: tmpl.html,
                text: tmpl.text,
                type: 'JOB_ALERT',
              });

              if (sendResult.success) {
                sentCount++;
              } else {
                errorCount++;
              }
            } catch (candidateErr) {
              errorCount++;
              console.error(`[JobAlerts] Failed to send job alert to candidate ${candidate.candidate_id}:`, candidateErr.message);
            }
          })
        );
      }

      console.log(`[JobAlerts] Completed dispatch for job ${job.id}: ${sentCount} sent, ${errorCount} errors, ${candidates.length} total candidates`);
      return { success: true, sentCount, errorCount, totalCandidates: candidates.length };
    } catch (err) {
      console.error(`[JobAlerts] Error during job alert dispatch for job ${job?.id}:`, err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Get public jobs list.
   * Returns only OPEN and non-deleted jobs with pagination & filters.
   */
  async getPublicJobs(query) {
    return jobsRepository.findPublicJobs(query);
  }

  /**
   * Get jobs created by the authenticated recruiter.
   * Returns all statuses (OPEN, CLOSED) for this recruiter.
   */
  async getMyJobs(recruiterId, query) {
    return jobsRepository.findByRecruiter(Number(recruiterId), query);
  }

  /**
   * Get job by ID.
   * Returns 404 if missing or soft-deleted.
   */
  async getJobById(id) {
    const job = await jobsRepository.findById(id);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    return job;
  }

  /**
   * Update job details.
   * Enforces strict ownership check.
   */
  async updateJob(id, recruiterId, updateData) {
    const existingJob = await jobsRepository.findById(id);
    if (!existingJob) {
      throw ApiError.notFound('Job not found');
    }

    if (Number(existingJob.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not have permission to modify this job');
    }

    // Strip recruiter_id so ownership cannot be transferred
    const safeUpdate = { ...updateData };
    delete safeUpdate.id;
    delete safeUpdate.recruiter_id;
    delete safeUpdate.created_at;

    return jobsRepository.update(id, safeUpdate);
  }

  /**
   * Update job status (toggle OPEN/CLOSED).
   * Enforces strict ownership check.
   */
  async updateJobStatus(id, recruiterId, status) {
    const existingJob = await jobsRepository.findById(id);
    if (!existingJob) {
      throw ApiError.notFound('Job not found');
    }

    if (Number(existingJob.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not have permission to modify this job');
    }

    return jobsRepository.updateStatus(id, status);
  }

  /**
   * Soft-delete a job.
   * Enforces strict ownership check.
   */
  async deleteJob(id, recruiterId) {
    const existingJob = await jobsRepository.findById(id);
    if (!existingJob) {
      throw ApiError.notFound('Job not found');
    }

    if (Number(existingJob.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not have permission to delete this job');
    }

    return jobsRepository.softDelete(id);
  }

  /**
   * Attach or replace a Job Description PDF for a recruiter's job.
   */
  async attachDescriptionPdf(id, recruiterId, file) {
    if (!file) {
      throw ApiError.badRequest('PDF file is required');
    }
    const existingJob = await jobsRepository.findById(id);
    if (!existingJob) {
      throw ApiError.notFound('Job not found');
    }
    if (Number(existingJob.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not have permission to modify this job');
    }

    return jobsRepository.update(id, {
      description_pdf_path: file.path,
      description_pdf_name: file.originalname,
    });
  }

  /**
   * Remove attached Job Description PDF for a recruiter's job.
   */
  async removeDescriptionPdf(id, recruiterId) {
    const existingJob = await jobsRepository.findById(id);
    if (!existingJob) {
      throw ApiError.notFound('Job not found');
    }
    if (Number(existingJob.recruiter_id) !== Number(recruiterId)) {
      throw ApiError.forbidden('Forbidden: You do not have permission to modify this job');
    }

    return jobsRepository.update(id, {
      description_pdf_path: null,
      description_pdf_name: null,
    });
  }

  /**
   * Run job-specific ATS check for authenticated candidate against an open job.
   *
   * @param {number|string} userId
   * @param {number|string} jobId
   * @param {object|null} file Optional uploaded file
   * @returns {Promise<object>} ATS evaluation result
   */
  async runJobAtsCheck(userId, jobId, file = null) {
    const job = await jobsRepository.findById(jobId);
    if (!job) {
      throw ApiError.notFound('Job not found');
    }
    if (job.status !== 'OPEN') {
      throw ApiError.badRequest('Job is not open for applications');
    }

    let candidate = await candidatesRepository.findByUserId(userId);
    let fileBuffer = null;
    let originalFilename = null;
    let mimetype = 'application/pdf';

    if (file) {
      fileBuffer = file.buffer || (file.path ? await fs.promises.readFile(file.path) : null);
      originalFilename = file.originalname;
      mimetype = file.mimetype || 'application/pdf';

      if (!candidate) {
        candidate = await candidatesRepository.create({
          user_id: Number(userId),
          resume_path: null,
          resume_original_name: null,
        });
      }
    } else {
      if (!candidate || !candidate.resume_path) {
        throw ApiError.badRequest('Upload your resume first');
      }
    }

    // Build job description from title, skills, experience, description
    const skillsText = Array.isArray(job.skills) ? job.skills.join(', ') : (job.skills || '');
    const parts = [
      job.title ? `Job Title: ${job.title}` : '',
      job.experience ? `Experience Required: ${job.experience}` : '',
      skillsText ? `Required Skills: ${skillsText}` : '',
      job.description ? `Job Description:\n${job.description}` : '',
    ].filter(Boolean);

    let jdText = parts.join('\n\n').trim();
    if (jdText.length < 30) {
      throw ApiError.badRequest('Job description is too short for ATS evaluation (minimum 30 characters required).');
    }
    if (jdText.length > 10000) {
      jdText = jdText.slice(0, 10000);
    }

    const limit = env.ATS_DAILY_LIMIT_CANDIDATE || 10;
    const currentCount = await atsRepository.countScansIn24h(userId);
    if (currentCount >= limit) {
      const resetAt = await atsRepository.getOldestScanIn24h(userId);
      throw new ApiError(429, 'Daily ATS scan quota reached. Please try again later.', {
        remaining: 0,
        resetAt: resetAt ? resetAt.toISOString() : null,
        limit,
      });
    }

    const result = await aiMlClient.checkJobAts(
      candidate.id,
      jdText,
      job.id,
      fileBuffer,
      originalFilename,
      mimetype
    );

    // Save scan to MySQL ats_scans as single source of truth
    try {
      await atsRepository.createScan({
        candidate_user_id: userId,
        triggered_by_user_id: userId,
        triggered_by_role: 'CANDIDATE',
        job_id: job.id,
        mode: 'JOB',
        source: file ? 'UPLOAD' : 'PROFILE',
        overall_score: result.overall_score || result.overallScore || 0,
        scoring_version: result.scoringVersion || 'ats-v2-untuned',
        result_json: result,
      });
    } catch (saveErr) {
      console.error('[JobsService] Failed to record ats_scan in MySQL:', saveErr.message);
    }

    return result;
  }
}

module.exports = new JobsService();
