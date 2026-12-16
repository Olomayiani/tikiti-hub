import { authService } from '../services/auth.service.js';
import { success, created } from '../utils/apiResponse.js';

export const authController = {
  register: async (req, res, next) => {
    try {
      const user = await authService.register(req.body);
      created(res, user, 'Registration successful');
    } catch (error) { next(error); }
  },

  login: async (req, res, next) => {
    try {
      const result = await authService.login(req.body);
      success(res, result, 200, 'Login successful');
    } catch (error) { next(error); }
  },

  requestPasswordReset: async (req, res, next) => {
    try { success(res, await authService.requestPasswordReset(req.body), 200, 'Password reset request received'); } catch (error) { next(error); }
  },

  resetPassword: async (req, res, next) => {
    try { success(res, await authService.resetPassword(req.body), 200, 'Password updated'); } catch (error) { next(error); }
  },

  getProfile: async (req, res, next) => {
    try {
      const profile = await authService.getProfile(req.user.id);
      success(res, profile, 200, 'Profile retrieved');
    } catch (error) { next(error); }
  },
};
