import * as roomService from '../services/roomService.js';

export const roomChannel = (code) => `room:${code}`;
export const userChannel = (userId) => `user:${userId}`;

// Sends each connected member their own view of the room (their role is only in their copy).
export async function broadcastRoom(io, code) {
  if (!io) return;
  const sockets = await io.in(roomChannel(code)).fetchSockets();
  await Promise.all(
    sockets.map(async (s) => {
      try {
        const view = await roomService.getRoomView(code, s.data.userId);
        io.to(s.id).emit('room:updated', view);
      } catch {
        // Room is gone (cancelled and cleaned up); handled by closeRoom.
      }
    })
  );
}

export function closeRoom(io, code, reason) {
  if (!io) return;
  io.to(roomChannel(code)).emit('room:closed', { code, reason });
  io.in(roomChannel(code)).socketsLeave(roomChannel(code));
}

export function removeFromRoom(io, code, userId) {
  if (!io) return;
  io.to(userChannel(userId)).emit('room:removed', { code });
  io.in(userChannel(userId)).socketsLeave(roomChannel(code));
}
