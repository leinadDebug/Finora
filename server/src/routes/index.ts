import { Router } from 'express';
import type { Config } from '../config/env';
import { accountController } from '../controllers/accountController';
import { authController } from '../controllers/authController';
import { beneficiaryController } from '../controllers/beneficiaryController';
import { cardController } from '../controllers/cardController';
import { hubController } from '../controllers/hubController';
import { insightController } from '../controllers/insightController';
import { moneyController } from '../controllers/moneyController';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import type { JsonRepository } from '../repositories/jsonRepository';

export function apiRouter(repo: JsonRepository, config: Config) {
  const router = Router();
  const auth = authController(repo, config);
  const accounts = accountController(repo);
  const money = moneyController(repo);
  const people = beneficiaryController(repo);
  const cards = cardController(repo);
  const insights = insightController(repo);
  const hub = hubController(repo);
  const limit = rateLimit(30, 5 * 60_000);

  router.get('/health', (_req, res) => void res.json({ ok: true }));
  router.post('/auth/login', limit, auth.login);
  router.post('/auth/register', limit, auth.register);

  router.use(requireAuth(repo));
  router.post('/auth/logout', auth.logout);
  router.post('/auth/logout-others', auth.logoutOthers);
  router.post('/auth/password', limit, auth.changePassword);

  router.get('/accounts', accounts.list);
  router.get('/accounts/me', accounts.me);
  router.patch('/accounts/me', accounts.updateProfile);
  router.patch('/accounts/me/preferences', accounts.updatePreferences);
  router.put('/accounts/budget', accounts.setBudget);
  router.post('/accounts/reset-demo', accounts.resetDemo);

  router.get('/transactions', money.listTransactions);
  router.get('/transactions/:id', money.getTransaction);
  router.post('/transfers', money.transfer);
  router.post('/deposits', money.deposit);
  router.get('/payment-requests', money.listRequests);
  router.post('/payment-requests', money.createRequest);
  router.post('/payment-requests/:id/simulate-payment', money.payRequest);
  router.post('/payment-requests/:id/cancel', money.cancelRequest);

  router.get('/beneficiaries', people.list);
  router.post('/beneficiaries', people.create);
  router.patch('/beneficiaries/:id', people.update);
  router.delete('/beneficiaries/:id', people.remove);

  router.get('/cards', cards.list);
  router.post('/cards', cards.create);
  router.patch('/cards/:id', cards.update);
  router.post('/cards/:id/purchases', cards.purchase);

  router.get('/analytics/spending', insights.spending);
  router.get('/notifications', insights.notifications);
  router.post('/notifications/read-all', insights.readAll);
  router.post('/notifications/:id/read', insights.readOne);
  router.get('/hub', hub.get);
  router.post('/hub/:operation', hub.run);
  return router;
}
