import { Router } from 'express';
import * as controller from '../controllers/roomController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createRoomSchema,
  joinRoomSchema,
  readySchema,
  settingsPatchSchema,
  playingAreaSchema,
} from '../validators/rooms.js';

const router = Router();
router.use(requireAuth);

router.get('/current', controller.current);
router.post('/', validate(createRoomSchema), controller.create);
router.post('/join', validate(joinRoomSchema), controller.join);
router.get('/:code', controller.view);
router.post('/:code/leave', controller.leave);
router.post('/:code/ready', validate(readySchema), controller.ready);
router.post('/:code/start', controller.start);
router.post('/:code/cancel', controller.cancel);
router.patch('/:code/settings', validate(settingsPatchSchema), controller.updateSettings);
router.patch('/:code/area', validate(playingAreaSchema), controller.setArea);
router.delete('/:code/members/:userId', controller.removeMember);

export default router;
