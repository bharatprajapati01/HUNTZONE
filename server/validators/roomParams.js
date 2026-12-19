import { ROOM_CODE_PATTERN } from '../utils/roomCode.js';
import { AppError } from '../utils/AppError.js';

export function parseRoomCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (!ROOM_CODE_PATTERN.test(code)) throw new AppError('Room codes are 6 characters', 422);
  return code;
}
