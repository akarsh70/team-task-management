import { asyncHandler } from '../../utils/asyncHandler.js';
import { authService } from './auth.service.js';

export const authController = {
  register: asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  }),

  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    res.status(200).json(result);
  }),

  refresh: asyncHandler(async (req, res) => {
    const result = await authService.refresh({ refreshToken: req.body.refreshToken });
    res.status(200).json(result);
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout({ refreshToken: req.body.refreshToken });
    res.status(204).send();
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.me(req.user.id);
    res.status(200).json({ user });
  }),
};
