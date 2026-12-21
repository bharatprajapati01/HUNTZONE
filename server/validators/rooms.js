import { z } from 'zod';
import { ROOM_CODE_PATTERN } from '../utils/roomCode.js';

const code = z.string().trim().toUpperCase().regex(ROOM_CODE_PATTERN, 'Room codes are 6 characters');

const settings = z.object({
  detectionRadiusM: z.number().int().min(10).max(1000).optional(),
  taggingRadiusM: z.number().int().min(5).max(100).optional(),
  matchDurationMin: z.number().int().min(5).max(120).optional(),
  startRadiusM: z.number().int().min(50).max(5000).optional(),
  damagePerTick: z.number().int().min(1).max(100).optional(),
  damageIntervalSec: z.number().int().min(5).max(120).optional(),
});

export const createRoomSchema = z.object({
  name: z.string().trim().min(3, 'Room name needs 3+ characters').max(40),
  maxPlayers: z.number().int().min(2, 'Rooms need 2 to 10 players').max(10, 'Rooms need 2 to 10 players'),
  settings: settings.optional(),
});

export const joinRoomSchema = z.object({ code });
export const codeParamSchema = z.object({ code });
export const readySchema = z.object({ ready: z.boolean() });
export const settingsPatchSchema = settings.refine((v) => Object.keys(v).length > 0, 'Nothing to update');
export const removeMemberSchema = z.object({ userId: z.string().regex(/^[a-f0-9]{24}$/, 'Invalid user id') });

export const playingAreaSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusM: z.number().int().min(100, 'Playing area must be at least 100 m').max(1000, 'Playing area can be at most 1000 m'),
});

export const locationFixSchema = z.object({
  code,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(10000),
  timestamp: z.number().int().positive(),
});
