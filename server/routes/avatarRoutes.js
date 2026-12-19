import { Router } from 'express';
import * as controller from '../controllers/avatarController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { avatarSelectionSchema } from '../validators/avatars.js';

const router = Router();

router.get('/', controller.list);
router.put('/selection', requireAuth, validate(avatarSelectionSchema), controller.select);

export default router;
