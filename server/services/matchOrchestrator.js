import * as roomService from './roomService.js';
import * as gameEngine from './gameEngine.js';
import GamePlayer from '../models/GamePlayer.js';

// Starts a match: roomService validates the lobby and assigns roles; the engine then runs the match.
export async function beginMatch(io, hostId, code) {
  const room = await roomService.startMatch(hostId, code);
  const members = await GamePlayer.find({ roomId: room._id, active: true });
  gameEngine.begin({ io, room, members });
  return room;
}
