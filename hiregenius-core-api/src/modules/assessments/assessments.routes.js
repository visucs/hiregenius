const express = require('express');
const verifyJwt = require('../../middleware/verifyJwt');
const requireRole = require('../../middleware/requireRole');
const assessmentsController = require('./assessments.controller');

const router = express.Router();

router.use(verifyJwt, requireRole('RECRUITER'));

router.get('/jobs/:jobId', (req, res, next) => assessmentsController.listForJob(req, res, next));
router.post('/jobs/:jobId/generate', (req, res, next) => assessmentsController.generateForJob(req, res, next));
router.patch('/:id/status', (req, res, next) => assessmentsController.updateStatus(req, res, next));
router.delete('/:id', (req, res, next) => assessmentsController.deleteAssessment(req, res, next));

module.exports = router;
