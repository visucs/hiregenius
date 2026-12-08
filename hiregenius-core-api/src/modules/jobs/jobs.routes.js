const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const jobsController = require('./jobs.controller');
const verifyJwt = require('../../middleware/verifyJwt');
const requireRole = require('../../middleware/requireRole');
const {
  validate,
  createJobSchema,
  updateJobSchema,
  updateStatusSchema,
  jobIdParamSchema,
  jobIdRouteParamSchema,
  listJobsQuerySchema,
} = require('./jobs.validation');
const { atsRateLimiter } = require('../../middleware/rateLimiter');
const { optionalResumeUploadMiddleware } = require('../candidates/candidates.validation');

const jdUploadDir = path.resolve(process.cwd(), 'uploads', 'job-descriptions');
fs.mkdirSync(jdUploadDir, { recursive: true });

const jdPdfUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, jdUploadDir),
    filename: (req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `job-${req.params.id || 'new'}-${Date.now()}-${safeName}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      return cb(null, true);
    }
    return cb(new Error('Only PDF files are allowed for job descriptions'));
  },
});

const router = express.Router();

/**
 * Public routes
 */
// GET /api/jobs - List open jobs with pagination & filters
router.get('/', validate(listJobsQuerySchema, 'query'), (req, res, next) =>
  jobsController.getPublicJobs(req, res, next),
);

/**
 * Recruiter protected routes
 * Note: /mine must be declared BEFORE /:id
 */
// GET /api/jobs/mine - List recruiter's own jobs
router.get(
  '/mine',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(listJobsQuerySchema, 'query'),
  (req, res, next) => jobsController.getMyJobs(req, res, next),
);

// GET /api/jobs/:id - Public job details (404 if missing or deleted)
router.get('/:id', validate(jobIdParamSchema, 'params'), (req, res, next) =>
  jobsController.getJobById(req, res, next),
);

// POST /api/jobs - Create a job posting (Recruiter only)
router.post(
  '/',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(createJobSchema, 'body'),
  (req, res, next) => jobsController.createJob(req, res, next),
);

// PUT /api/jobs/:id - Update job posting (Recruiter owner only)
router.put(
  '/:id',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(jobIdParamSchema, 'params'),
  validate(updateJobSchema, 'body'),
  (req, res, next) => jobsController.updateJob(req, res, next),
);

// PATCH /api/jobs/:id/status - Update job status OPEN/CLOSED (Recruiter owner only)
router.patch(
  '/:id/status',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(jobIdParamSchema, 'params'),
  validate(updateStatusSchema, 'body'),
  (req, res, next) => jobsController.updateStatus(req, res, next),
);

// DELETE /api/jobs/:id - Soft-delete job (Recruiter owner only)
router.delete(
  '/:id',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(jobIdParamSchema, 'params'),
  (req, res, next) => jobsController.deleteJob(req, res, next),
);

// POST /api/jobs/:id/description-pdf - Upload/replace job description PDF (Recruiter owner only)
router.post(
  '/:id/description-pdf',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(jobIdParamSchema, 'params'),
  jdPdfUpload.single('pdf'),
  (req, res, next) => jobsController.uploadDescriptionPdf(req, res, next),
);

// GET /api/jobs/:id/description-pdf - Download attached job description PDF
router.get(
  '/:id/description-pdf',
  validate(jobIdParamSchema, 'params'),
  (req, res, next) => jobsController.downloadDescriptionPdf(req, res, next),
);

// DELETE /api/jobs/:id/description-pdf - Remove attached job description PDF (Recruiter owner only)
router.delete(
  '/:id/description-pdf',
  verifyJwt,
  requireRole('RECRUITER'),
  validate(jobIdParamSchema, 'params'),
  (req, res, next) => jobsController.deleteDescriptionPdf(req, res, next),
);


// POST /api/jobs/:jobId/ats-check - Run job-specific ATS check for open job (Candidate only)
router.post(
  '/:jobId/ats-check',
  verifyJwt,
  requireRole('CANDIDATE'),
  atsRateLimiter,
  optionalResumeUploadMiddleware,
  validate(jobIdRouteParamSchema, 'params'),
  (req, res, next) => jobsController.checkJobAts(req, res, next),
);

module.exports = router;
