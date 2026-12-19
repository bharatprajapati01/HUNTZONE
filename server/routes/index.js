import { Router } from 'express';
import authRoutes from './authRoutes.js';
import avatarRoutes from './avatarRoutes.js';
import roomRoutes from './roomRoutes.js';
import matchRoutes, { leaderboardRouter } from './matchRoutes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true, service: 'huntzone-api' }));
router.use('/auth', authRoutes);
router.use('/avatars', avatarRoutes);
router.use('/rooms', roomRoutes);
router.use('/matches', matchRoutes);
router.use('/leaderboard', leaderboardRouter);

export default router;
