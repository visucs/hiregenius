const express = require('express');
const verifyJwt = require('../../middleware/verifyJwt');
const profilesController = require('./profiles.controller');
const { updateUserProfileSchema, validate } = require('./profiles.validation');

const router = express.Router();

// Accessible to all authenticated roles (CANDIDATE, RECRUITER, ADMIN)
router.get('/me', verifyJwt, (req, res, next) => profilesController.getMyProfile(req, res, next));
router.put(
  '/me',
  verifyJwt,
  validate(updateUserProfileSchema, 'body'),
  (req, res, next) => profilesController.updateMyProfile(req, res, next)
);
router.patch(
  '/me',
  verifyJwt,
  validate(updateUserProfileSchema, 'body'),
  (req, res, next) => profilesController.updateMyProfile(req, res, next)
);

module.exports = router;
