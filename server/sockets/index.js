import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as roomService from '../services/roomService.js';
import { broadcastRoom, roomChannel, userChannel } from './broadcast.js';
import { parseRoomCode } from '../validators/roomParams.js';
import { locationFixSchema } from '../validators/rooms.js';
import * as locationService from '../services/locationService.js';
import * as gameEngine from '../services/gameEngine.js';
import { beginMatch } from '../services/matchOrchestrator.js';

// Runs an action and always acknowledges the client with { ok, ... } or { ok: false, error }.
async function handle(ack, fn) {
  try {
    const data = await fn();
    if (typeof ack === 'function') ack({ ok: true, ...(data || {}) });
  } catch (err) {
    if (typeof ack === 'function') ack({ ok: false, error: err.message || 'Something went wrong' });
    if (!err.statusCode) console.error('[socket]', err);
  }
}

export function initSockets(httpServer, io = null) {
  const server =
    io ||
    new Server(httpServer, {
      cors: { origin: env.clientOrigin, credentials: true },
      pingInterval: 20000,
      pingTimeout: 20000,
    });

  // Every socket must present a valid JWT. Identity comes only from the token.
  server.use((socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth?.token, env.jwtSecret);
      socket.data.userId = payload.sub;
      socket.data.username = payload.username;
      socket.userId = payload.sub;
      socket.join(userChannel(payload.sub));
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  server.on('connection', async (socket) => {
    // Rejoin the room channel after a reconnect or page reload.
    const current = await roomService.findCurrentMembership(socket.userId).catch(() => null);
    if (current) socket.join(roomChannel(current.room.roomCode));

    socket.on('room:join', ({ code } = {}, ack) =>
      handle(ack, async () => {
        const normalized = parseRoomCode(code);
        await roomService.joinRoom(socket.userId, normalized);
        socket.join(roomChannel(normalized));
        await broadcastRoom(server, normalized);
        return { view: await roomService.getRoomView(normalized, socket.userId) };
      })
    );

    socket.on('room:leave', ({ code } = {}, ack) =>
      handle(ack, async () => {
        const normalized = parseRoomCode(code);
        await roomService.leaveRoom(socket.userId, normalized);
        socket.leave(roomChannel(normalized));
        await broadcastRoom(server, normalized);
      })
    );

    socket.on('game:ready', ({ code, ready } = {}, ack) =>
      handle(ack, async () => {
        const normalized = parseRoomCode(code);
        if (typeof ready !== 'boolean') throw Object.assign(new Error('ready must be true or false'), { statusCode: 422 });
        await roomService.setReady(socket.userId, normalized, ready);
        await broadcastRoom(server, normalized);
      })
    );

    // GPS fix from the player's device. Only accepted during a match, and only for active members.
    socket.on('location:update', (payload = {}, ack) =>
      handle(ack, async () => {
        const parsed = locationFixSchema.safeParse(payload);
        if (!parsed.success) throw Object.assign(new Error(parsed.error.issues[0].message), { statusCode: 422 });
        const { room } = await roomService.requirePlayingMember(socket.userId, parsed.data.code);
        const result = locationService.recordFix({
          roomId: room._id,
          userId: socket.userId,
          fix: parsed.data,
          playingArea: room.playingArea,
        });
        return { accepted: result.accepted, reason: result.reason, status: result.status, flags: result.flags || [] };
      })
    );

    // Seeker tags a nearby Hider. The server re-checks every rule.
    socket.on('player:tag', ({ code, targetUserId } = {}, ack) =>
      handle(ack, async () => {
        const normalized = parseRoomCode(code);
        if (typeof targetUserId !== 'string' || !/^[a-f0-9]{24}$/.test(targetUserId)) {
          throw Object.assign(new Error('Invalid target'), { statusCode: 422 });
        }
        return gameEngine.tag({ code: normalized, seekerId: socket.userId, targetId: targetUserId });
      })
    );

    socket.on('game:start', ({ code } = {}, ack) =>
      handle(ack, async () => {
        const normalized = parseRoomCode(code);
        await beginMatch(server, socket.userId, normalized);
        await broadcastRoom(server, normalized);
      })
    );
  });

  return server;
}
