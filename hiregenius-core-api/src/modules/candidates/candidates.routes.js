const express = require('express');
const candidatesController = require('./candidates.controller');
const verifyJwt = require('../../middleware/verifyJwt');
const requireRole = require('../../middleware/requireRole');
const {
  candidateIdParamSchema,
  resumeUploadMiddleware,
  optionalResumeUploadMiddleware,
  getAtsQuerySchema,
  updateCandidateProfileSchema,
  validate,
} = require('./candidates.validation');
const { atsRateLimiter } = require('../../middleware/rateLimiter');

const router = express.Router();

/**
 * Public Routes (Signed token required)
 */
// GET/POST /api/candidates/job-alerts/unsubscribe - Public endpoint to unsubscribe via signed token
router.get('/job-alerts/unsubscribe', (req, res, next) => candidatesController.unsubscribeJobAlerts(req, res, next));
router.post('/job-alerts/unsubscribe', (req, res, next) => candidatesController.unsubscribeJobAlerts(req, res, next));

/**
 * Candidate Protected Routes
 * Note: Specific static routes (/me/resume, /me) must be registered before param route (/:id)
 */

// POST /api/candidates/me/resume - Upload/update candidate's own resume
router.post(
  '/me/resume',
  verifyJwt,
  requireRole('CANDIDATE'),
  resumeUploadMiddleware,
  (req, res, next) => candidatesController.uploadResume(req, res, next),
);

// GET /api/candidates/me/resume/parsed - Get candidate's own parsed structured resume data
router.get(
  '/me/resume/parsed',
  verifyJwt,
  requireRole('CANDIDATE'),
  (req, res, next) => candidatesController.getParsedResume(req, res, next),
);

// GET /api/candidates/me - Get candidate's own profile and resume info
router.get(
  '/me',
  verifyJwt,
  requireRole('CANDIDATE'),
  (req, res, next) => candidatesController.getMyProfile(req, res, next),
);

// GET /api/candidates/me/profile - Get candidate's editable About / Profile details
router.get(
  '/me/profile',
  verifyJwt,
  requireRole('CANDIDATE'),
  (req, res, next) => candidatesController.getProfileDetails(req, res, next),
);

// PUT & PATCH /api/candidates/me/profile - Update candidate's About / Profile details
router.put(
  '/me/profile',
  verifyJwt,
  requireRole('CANDIDATE'),
  validate(updateCandidateProfileSchema, 'body'),
  (req, res, next) => candidatesController.updateProfileDetails(req, res, next),
);

router.patch(
  '/me/profile',
  verifyJwt,
  requireRole('CANDIDATE'),
  validate(updateCandidateProfileSchema, 'body'),
  (req, res, next) => candidatesController.updateProfileDetails(req, res, next),
);

// GET /api/candidates/me/preferences - Get candidate notification preferences
router.get(
  '/me/preferences',
  verifyJwt,
  requireRole('CANDIDATE'),
  (req, res, next) => candidatesController.getPreferences(req, res, next),
);

// PATCH /api/candidates/me/preferences - Update candidate notification preferences
router.patch(
  '/me/preferences',
  verifyJwt,
  requireRole('CANDIDATE'),
  (req, res, next) => candidatesController.updatePreferences(req, res, next),
);


// POST /api/candidates/me/ats-check - Run general ATS readability/structure check (optional file)
router.post(
  '/me/ats-check',
  verifyJwt,
  requireRole('CANDIDATE'),
  atsRateLimiter,
  optionalResumeUploadMiddleware,
  (req, res, next) => candidatesController.checkGeneralAts(req, res, next),
);

// GET /api/candidates/me/ats - Get candidate's own ATS result (optional ?jobId=)
router.get(
  '/me/ats',
  verifyJwt,
  requireRole('CANDIDATE'),
  atsRateLimiter,
  validate(getAtsQuerySchema, 'query'),
  (req, res, next) => candidatesController.getMyAts(req, res, next),
);

/**
 * Recruiter Protected Routes
 */

// GET /api/candidates/:id/resume/parsed - Get candidate parsed resume for recruiter (with application link)
router.get(
  '/:id/resume/parsed',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(candidateIdParamSchema, 'params'),
  (req, res, next) => candidatesController.getParsedResumeForRecruiter(req, res, next),
);

// GET /api/candidates/:id - Get candidate detail (Recruiter must own a job applied to by this candidate)
router.get(
  '/:id',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(candidateIdParamSchema, 'params'),
  (req, res, next) => candidatesController.getCandidateById(req, res, next),
);

module.exports = router;

