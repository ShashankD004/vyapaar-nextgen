import { authService } from '../services/auth.service.js';
import { formatSuccessResponse } from '../utils/response.js';
import { config } from '../config/env.js';

export class AuthController {
  async register(req, res, next) {
    try {
      const { firstName, lastName, email, password } = req.body;
      const result = await authService.register({
        firstName,
        lastName,
        email,
        password,
        correlationId: req.correlationId
      });

      res.status(201).json(formatSuccessResponse(result, 'Registration successful.'));
    } catch (err) {
      next(err);
    }
  }

  async verifyEmail(req, res, next) {
    try {
      const { token } = req.body;
      const result = await authService.verifyEmail(token, req.correlationId);
      res.status(200).json(formatSuccessResponse(result, 'Email verification successful.'));
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      const createdIp = req.ip || req.socket?.remoteAddress;

      const result = await authService.login({
        email,
        password,
        deviceInfo,
        createdIp
      });

      res.status(200).json(formatSuccessResponse(result, 'Login successful.'));
    } catch (err) {
      next(err);
    }
  }

  async refresh(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      const createdIp = req.ip || req.socket?.remoteAddress;

      const result = await authService.refreshTokens({
        refreshToken,
        deviceInfo,
        createdIp
      });

      res.status(200).json(formatSuccessResponse(result, 'Tokens refreshed successfully.'));
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      const { refreshToken } = req.body;
      await authService.logout(refreshToken);
      res.status(200).json(formatSuccessResponse(null, 'Logged out successfully.'));
    } catch (err) {
      next(err);
    }
  }

  async logoutAll(req, res, next) {
    try {
      const result = await authService.logoutAll(req.user.id);
      res.status(200).json(formatSuccessResponse(result, 'All active sessions have been revoked.'));
    } catch (err) {
      next(err);
    }
  }

  async getMe(req, res, next) {
    try {
      const user = await authService.getMe(req.user.id);
      res.status(200).json(formatSuccessResponse(user, 'User profile retrieved successfully.'));
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      res.status(200).json(formatSuccessResponse(result, result.message));
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;
      const result = await authService.resetPassword({
        token,
        newPassword,
        correlationId: req.correlationId
      });
      res.status(200).json(formatSuccessResponse(result, result.message));
    } catch (err) {
      next(err);
    }
  }

  async googleConfig(_req, res) {
    res.status(200).json(
      formatSuccessResponse(
        {
          enabled: Boolean(config.google.clientId),
          clientId: config.google.clientId || null,
          callbackUrl: config.google.callbackUrl
        },
        'Google OAuth configuration retrieved.'
      )
    );
  }

  async googleLogin(req, res, next) {
    try {
      const { idToken } = req.body;
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      const createdIp = req.ip || req.socket?.remoteAddress;
      const result = await authService.googleLogin({ idToken, deviceInfo, createdIp });
      res.status(200).json(formatSuccessResponse(result, 'Google Sign-In successful.'));
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();

