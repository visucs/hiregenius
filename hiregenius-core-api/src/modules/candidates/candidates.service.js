const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const candidatesRepository = require('./candidates.repository');
const aiMlClient = require('./aiMlClient.service');
const atsRepository = require('../ats/ats.repository');
const emailService = require('../email/email.service');
const {
  resumeUpdatedTemplate,
  welcomeProfileSetupTemplate,
} = require('../email/email.templates');
const db = require('../../config/db');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');


class CandidatesService {
  /**
   * Generates a tamper-proof signed JWT token for job alerts unsubscription.
   *
   * @param {number|string} candidateId
   * @returns {string}
   */
  generateUnsubscribeToken(candidateId) {
    return jwt.sign(
      { candidateId: Number(candidateId), purpose: 'unsubscribe_job_alerts' },
      env.JWT_SIGNING_KEY,
      { expiresIn: '90d', algorithm: 'HS256' }
    );
  }

  /**
   * Verifies and decodes a signed job alerts unsubscribe token.
   *
   * @param {string} token
   * @returns {{ candidateId: number, purpose: string }}
   */
  verifyUnsubscribeToken(token) {
    if (!token || typeof token !== 'string') {
      throw ApiError.badRequest('Unsubscribe token is required');
    }
    try {
      const decoded = jwt.verify(token, env.JWT_SIGNING_KEY, { algorithms: ['HS256'] });
      if (decoded.purpose !== 'unsubscribe_job_alerts' || !decoded.candidateId) {
        throw ApiError.badRequest('Invalid unsubscribe token');
      }
      return decoded;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw ApiError.badRequest('Invalid or expired unsubscribe link');
    }
  }

  /**
   * Unsubscribes a candidate from job alerts using a signed token.
   *
   * @param {string} token
   * @returns {Promise<{ success: boolean, candidateId: number, job_alerts_opt_in: boolean, message: string }>}
   */
  async unsubscribeJobAlerts(token) {
    const decoded = this.verifyUnsubscribeToken(token);
    const candidate = await candidatesRepository.findById(decoded.candidateId);
    if (!candidate) {
      throw ApiError.notFound('Candidate record not found');
    }

    const updated = await candidatesRepository.updateJobAlertsOptIn(candidate.id, false);
    return {
      success: true,
      candidateId: candidate.id,
      job_alerts_opt_in: Boolean(updated.job_alerts_opt_in),
      message: 'You have been successfully unsubscribed from job alert emails.',
    };
  }

  /**
   * Upload or update resume reference for the authenticated candidate
   * Dispatches email confirmation asynchronously:
   * - Re-upload: Security notification (Your resume was updated)
   * - First-ever upload: Welcome/Profile setup confirmation
   */
  async uploadResume(userId, file) {
    if (!file) {
      throw ApiError.badRequest('Resume file is required');
    }

    // Store relative path with forward slashes for cross-platform consistency
    const projectRoot = path.resolve(__dirname, '../../../');
    const relativePath = path.relative(projectRoot, file.path).replace(/\\/g, '/');
    const resumePath = relativePath.startsWith('uploads') ? relativePath : file.path.replace(/\\/g, '/');

    const existingCandidate = await candidatesRepository.findByUserId(userId);

    let result;
    if (existingCandidate) {
      const updated = await candidatesRepository.updateResume(existingCandidate.id, {
        resume_path: resumePath,
        resume_original_name: file.originalname,
      });
      result = { candidate: updated, isNew: false };
    } else {
      const created = await candidatesRepository.create({
        user_id: Number(userId),
        resume_path: resumePath,
        resume_original_name: file.originalname,
      });
      result = { candidate: created, isNew: true };
    }

    // Synchronous AI resume parsing with failure isolation
    let aiParsedData = null;
    try {
      const fileBuffer = file.buffer || (file.path ? await fs.promises.readFile(file.path) : null);
      if (fileBuffer) {
        aiParsedData = await aiMlClient.parseResume(
          result.candidate.id,
          fileBuffer,
          file.originalname,
          file.mimetype
        );
      }
    } catch (aiErr) {
      console.error(
        `[CandidatesService] AI resume parsing failed for candidate ${result.candidate.id}:`,
        aiErr.message
      );
    }

    // Non-blocking resume vector indexing for Candidate Ranking (RAG)
    try {
      aiMlClient.indexCandidateResume(result.candidate.id);
    } catch (ragErr) {
      console.warn(`[CandidatesService] Failed to trigger RAG indexing for candidate ${result.candidate.id}:`, ragErr.message);
    }

    // Non-blocking security/welcome notification email dispatch
    const dispatchPromise = (async () => {

      try {
        let user;
        try {
          user = await db('users').where('id', Number(userId)).first('name', 'email');
        } catch {
          // In test environments without seeded users table
        }

        if (!user || !user.email) return;

        if (existingCandidate) {
          // Re-upload: Security notification
          const tmpl = resumeUpdatedTemplate({
            candidateName: user.name,
            filename: file.originalname,
            updatedAt: new Date(),
          });
          await emailService.sendEmail({
            to: user.email,
            subject: tmpl.subject,
            html: tmpl.html,
            text: tmpl.text,
            type: 'RESUME_UPDATED',
          });
        } else {
          // First-ever upload: Welcome/Profile setup email
          const tmpl = welcomeProfileSetupTemplate({
            candidateName: user.name,
          });
          await emailService.sendEmail({
            to: user.email,
            subject: tmpl.subject,
            html: tmpl.html,
            text: tmpl.text,
            type: 'WELCOME_PROFILE_SETUP',
          });
        }
      } catch (err) {
        console.error(`[CandidatesService] Failed to dispatch resume notification email for user ${userId}:`, err.message);
      }
    })();

    // Attach for deterministic awaiting in test assertions
    result._dispatchPromise = dispatchPromise;
    return result;
  }

  /**
   * Get authenticated candidate's own profile and resume info
   * Returns 404 if no profile or resume uploaded yet
   */
  async getMyProfile(userId) {
    const candidate = await candidatesRepository.findByUserId(userId);
    if (!candidate || !candidate.resume_path) {
      throw ApiError.notFound('Candidate profile not found. Please upload your resume first.');
    }
    return candidate;
  }

  /**
   * Get candidate detail for a recruiter
   * Enforces ownership-adjacent check: recruiter can only view if candidate
   * has applied to one of THIS recruiter's jobs.
   */
  async getCandidateByIdForRecruiter(candidateId, recruiterId) {
    const candidate = await candidatesRepository.findById(candidateId);
    if (!candidate) {
      throw ApiError.notFound('Candidate not found');
    }

    const hasLink = await candidatesRepository.hasApplicationToRecruiter(candidateId, recruiterId);
    if (!hasLink) {
      throw ApiError.forbidden('Forbidden: You do not have permission to view this candidate profile');
    }

    const detailed = await candidatesRepository.findDetailWithUser(candidateId);
    return detailed || candidate;
  }

  /**
   * Get candidate notification preferences
   * @param {number|string} userId
   */
  async getPreferences(userId) {
    const candidate = await candidatesRepository.findByUserId(userId);
    if (!candidate) {
      return { job_alerts_opt_in: true };
    }
    return {
      job_alerts_opt_in: candidate.job_alerts_opt_in !== undefined ? Boolean(candidate.job_alerts_opt_in) : true,
    };
  }

  /**
   * Update candidate notification preferences
   * @param {number|string} userId
   * @param {{ job_alerts_opt_in: boolean }} param1
   */
  async updatePreferences(userId, { job_alerts_opt_in }) {
    if (typeof job_alerts_opt_in !== 'boolean') {
      throw ApiError.badRequest('job_alerts_opt_in must be a boolean');
    }
    let candidate = await candidatesRepository.findByUserId(userId);
    if (!candidate) {
      candidate = await candidatesRepository.create({
        user_id: Number(userId),
        resume_path: null,
        resume_original_name: null,
      });
    }
    const updated = await candidatesRepository.updateJobAlertsOptIn(candidate.id, job_alerts_opt_in);
    return {
      job_alerts_opt_in: Boolean(updated.job_alerts_opt_in),
    };
  }

  /**
   * Get parsed structured resume data for authenticated candidate
   * @param {number|string} userId
   * @returns {Promise<object>}
   */
  async getParsedResume(userId) {
    const candidate = await candidatesRepository.findByUserId(userId);
    if (!candidate || !candidate.resume_path) {
      throw ApiError.notFound('Candidate profile not found. Please upload your resume first.');
    }

    const parsedData = await aiMlClient.getParsedResume(candidate.id);
    if (!parsedData) {
      throw ApiError.notFound('No parsed resume data found for this candidate.');
    }
    return parsedData;
  }

  /**
   * Get candidate parsed structured resume data for recruiter
   * Enforces ownership guard: recruiter must own a job applied to by this candidate
   * @param {number|string} candidateId
   * @param {number|string} recruiterId
   * @returns {Promise<object>}
   */
  async getParsedResumeForRecruiter(candidateId, recruiterId) {
    const candidate = await candidatesRepository.findById(candidateId);
    if (!candidate) {
      throw ApiError.notFound('Candidate not found');
    }

    const hasLink = await candidatesRepository.hasApplicationToRecruiter(candidateId, recruiterId);
    if (!hasLink) {
      throw ApiError.forbidden('Forbidden: You do not have permission to view this candidate profile');
    }

    const parsedData = await aiMlClient.getParsedResume(candidate.id);
    if (!parsedData) {
      throw ApiError.notFound('No parsed resume data found for this candidate.');
    }
    return parsedData;
  }

  /**
   * Run general ATS check for authenticated candidate.
   * If a file is uploaded, forwards it directly WITHOUT replacing the candidate's stored resume.
   * If no file is uploaded, reads the candidate's stored resume from disk; if none, returns 400 "Upload your resume first".
   *
   * @param {number|string} userId
   * @param {object|null} file Uploaded file object from multer (optional)
   * @returns {Promise<object>} ATS evaluation result
   */
  async runGeneralAtsCheck(userId, file = null) {
    // Check rolling 24h quota for candidate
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

      const projectRoot = path.resolve(__dirname, '../../../');
      const fullPath = path.resolve(projectRoot, candidate.resume_path);

      try {
        await fs.promises.access(fullPath, fs.constants.R_OK);
        fileBuffer = await fs.promises.readFile(fullPath);
      } catch {
        throw ApiError.badRequest('Upload your resume first');
      }

      originalFilename = candidate.resume_original_name || path.basename(candidate.resume_path);
      const ext = path.extname(originalFilename).toLowerCase();
      mimetype = ext === '.docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf';
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw ApiError.badRequest('Upload your resume first');
    }

    const result = await aiMlClient.checkGeneralAts(candidate.id, fileBuffer, originalFilename, mimetype);

    // Save scan to MySQL ats_scans as single source of truth
    try {
      await atsRepository.createScan({
        candidate_user_id: userId,
        triggered_by_user_id: userId,
        triggered_by_role: 'CANDIDATE',
        job_id: null,
        mode: 'GENERAL',
        source: file ? 'UPLOAD' : 'PROFILE',
        overall_score: result.overall_score || result.overallScore || 0,
        scoring_version: result.scoringVersion || 'ats-v2-untuned',
        result_json: result,
      });
    } catch (saveErr) {
      console.error('[CandidatesService] Failed to record ats_scan in MySQL:', saveErr.message);
    }

    return result;
  }

  /**
   * Get candidate's stored ATS check result (own data only).
   *
   * @param {number|string} userId
   * @param {string|null} [jobId]
   * @returns {Promise<object>} ATS evaluation result
   */
  async getCandidateAts(userId, jobId = null) {
    const candidate = await candidatesRepository.findByUserId(userId);
    if (!candidate) {
      throw ApiError.notFound('No ATS evaluation found for candidate');
    }

    // 1. First check MySQL ats_scans (single source of truth)
    const latestScan = await atsRepository.getLatestForCandidate(userId, jobId, true);
    if (latestScan && latestScan.result) {
      return latestScan.result;
    }

    // 2. Fallback to legacy Mongo storage via aiMlClient
    return aiMlClient.getCandidateAts(candidate.id, jobId);
  }

  /**
   * Format candidate row + profile_data JSON into a clean profile response.
   */
  _formatProfileDetails(candidate, fallbackUser = null) {
    let extra = {};
    if (candidate?.profile_data) {
      try {
        extra = typeof candidate.profile_data === 'string'
          ? JSON.parse(candidate.profile_data)
          : candidate.profile_data;
      } catch {
        extra = {};
      }
    }

    return {
      name: candidate?.candidate_name || fallbackUser?.name || '',
      email: candidate?.candidate_email || fallbackUser?.email || '',
      phone: candidate?.phone || '',
      location: candidate?.location || '',
      linkedin: candidate?.linkedin_url || '',
      github: candidate?.github_url || '',
      portfolio: candidate?.portfolio_url || '',
      summary: candidate?.summary || '',
      skills: Array.isArray(extra.skills) ? extra.skills : [],
      languages: Array.isArray(extra.languages) ? extra.languages : [],
      hobbies: Array.isArray(extra.hobbies) ? extra.hobbies : [],
      resume_title: extra.resume_title || '',
      resume_design: extra.resume_design && typeof extra.resume_design === 'object' ? extra.resume_design : null,
      education: Array.isArray(extra.education) ? extra.education : [],
      projects: Array.isArray(extra.projects) ? extra.projects : [],
      experience: Array.isArray(extra.experience) ? extra.experience : [],
      certificates: Array.isArray(extra.certificates) ? extra.certificates : [],
      resumes: Array.isArray(extra.resumes) ? extra.resumes : [],
      resume_original_name: candidate?.resume_original_name || null,
    };
  }

  /**
   * Get authenticated candidate's About / Profile details (never 404s if resume not uploaded yet).
   */
  async getProfileDetails(userId) {
    const candidate = await candidatesRepository.findByUserId(userId);
    if (candidate) {
      return this._formatProfileDetails(candidate);
    }

    let user = null;
    try {
      user = await db('users').where('id', Number(userId)).first('name', 'email');
    } catch {
      // ignore if users table is absent in isolated tests
    }
    return this._formatProfileDetails(null, user);
  }

  /**
   * Update authenticated candidate's About / Profile details in backend DB.
   */
  async updateProfileDetails(userId, payload = {}) {
    const existing = await candidatesRepository.findByUserId(userId);
    const current = this._formatProfileDetails(existing);

    const profileData = {
      skills: payload.skills !== undefined ? payload.skills : current.skills,
      languages: payload.languages !== undefined ? payload.languages : current.languages,
      hobbies: payload.hobbies !== undefined ? payload.hobbies : current.hobbies,
      resume_title: payload.resume_title !== undefined ? payload.resume_title : current.resume_title,
      resume_design: payload.resume_design !== undefined ? payload.resume_design : current.resume_design,
      education: payload.education !== undefined ? payload.education : current.education,
      projects: payload.projects !== undefined ? payload.projects : current.projects,
      experience: payload.experience !== undefined ? payload.experience : current.experience,
      certificates: payload.certificates !== undefined ? payload.certificates : current.certificates,
      resumes: payload.resumes !== undefined ? payload.resumes : current.resumes,
    };

    const updated = await candidatesRepository.upsertProfileDetails(userId, {
      name: payload.name,
      phone: payload.phone,
      location: payload.location,
      linkedin_url: payload.linkedin,
      github_url: payload.github,
      portfolio_url: payload.portfolio,
      summary: payload.summary,
      profile_data: profileData,
    });

    return this._formatProfileDetails(updated);
  }
}

module.exports = new CandidatesService();

