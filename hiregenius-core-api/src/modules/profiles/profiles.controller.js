const profilesService = require('./profiles.service');
const ApiResponse = require('../../utils/ApiResponse');

class ProfilesController {
  async getMyProfile(req, res, next) {
    try {
      const userId = req.user.userId || req.user.id;
      const data = await profilesService.getMyProfile(userId, req.user.role);
      return ApiResponse.success(res, data, 'User profile retrieved successfully', 200);
    } catch (err) {
      return next(err);
    }
  }

  async updateMyProfile(req, res, next) {
    try {
      const userId = req.user.userId || req.user.id;
      const data = await profilesService.updateMyProfile(userId, req.user.role, req.body);
      return ApiResponse.success(res, data, 'User profile updated successfully', 200);
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new ProfilesController();
