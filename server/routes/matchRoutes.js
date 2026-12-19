import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as matchService from '../services/matchService.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(requireAuth);

router.get('/mine', async (req, res) => {
  const limit = Number(req.query.limit) || 20;
  res.json({ matches: await matchService.myMatches(req.userId, limit) });
});

router.get('/:id', async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new AppError('Match not found', 404);
  res.json({ match: await matchService.getMatch(req.userId, req.params.id) });
});

export const leaderboardRouter = Router();
leaderboardRouter.use(requireAuth);
leaderboardRouter.get('/', async (req, res) => {
  const sort = ['wins', 'matches', 'hider', 'seeker'].includes(req.query.sort) ? req.query.sort : 'wins';
  res.json({ sort, entries: await matchService.leaderboard(sort, Number(req.query.limit) || 50) });
});

export default router;
