import type { Request, Response } from 'express';
import type { Config } from '../config/env';
import type { JsonRepository } from '../repositories/jsonRepository';
import * as auth from '../services/auth';
import * as v from '../validators/schemas';

export const authController = (repo: JsonRepository, config: Config) => ({
  async login(req: Request, res: Response) {
    const { email, password } = v.loginSchema.parse(req.body);
    res.json(await auth.login(repo, email, password, config.sessionDays));
  },
  async register(req: Request, res: Response) {
    res.status(201).json(await auth.register(repo, v.registerSchema.parse(req.body), config.sessionDays));
  },
  async logout(req: Request, res: Response) {
    await auth.logout(repo, req.token);
    res.status(204).end();
  },
  async logoutOthers(req: Request, res: Response) {
    res.json(await auth.logoutOthers(repo, req.userId, req.token));
  },
  async changePassword(req: Request, res: Response) {
    const body = v.changePasswordSchema.parse(req.body);
    await auth.changePassword(repo, req.userId, req.token, body.currentPassword, body.newPassword);
    res.status(204).end();
  },
});
