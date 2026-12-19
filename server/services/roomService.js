import Room from '../models/Room.js';
import GamePlayer from '../models/GamePlayer.js';
import User from '../models/User.js';
import { generateRoomCode } from '../utils/roomCode.js';
import { assignRoles, MIN_PLAYERS } from '../utils/roles.js';
import { AppError } from '../utils/AppError.js';
import { clearPlayer, clearRoom } from './locationService.js';
import * as gameEngine from './gameEngine.js';

const OPEN_STATUSES = ['lobby', 'playing'];

async function findRoomOrThrow(code) {
  const room = await Room.findOne({ roomCode: code });
  if (!room) throw new AppError('Room not found', 404);
  return room;
}

async function getActiveMembership(userId, roomId) {
  return GamePlayer.findOne({ userId, roomId, active: true });
}

async function requireMember(userId, room) {
  const membership = await getActiveMembership(userId, room._id);
  if (!membership) throw new AppError('You are not in this room', 403);
  return membership;
}

function requireHost(userId, room) {
  if (room.hostId.toString() !== userId) throw new AppError('Only the host can do that', 403);
}

function requireLobby(room) {
  if (room.status !== 'lobby') throw new AppError('This action is only available in the lobby', 409);
}

// A user can belong to one open room at a time. Stale memberships are cleaned up as we find them.
export async function findCurrentMembership(userId) {
  const memberships = await GamePlayer.find({ userId, active: true });
  for (const m of memberships) {
    const room = await Room.findById(m.roomId);
    if (room && OPEN_STATUSES.includes(room.status)) return { room, membership: m };
    m.active = false;
    await m.save();
  }
  return null;
}

async function assertNotInRoom(userId) {
  if (await findCurrentMembership(userId)) {
    throw new AppError('You are already in a room. Leave it first.', 409);
  }
}

export async function createRoom(userId, input) {
  await assertNotInRoom(userId);
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  let roomCode = null;
  for (let attempt = 0; attempt < 5 && !roomCode; attempt++) {
    const candidate = generateRoomCode();
    if (!(await Room.exists({ roomCode: candidate }))) roomCode = candidate;
  }
  if (!roomCode) throw new AppError('Could not create a room right now. Try again.', 503);

  const room = await Room.create({
    roomCode,
    hostId: userId,
    name: input.name,
    maxPlayers: input.maxPlayers,
    settings: input.settings || {},
  });
  await GamePlayer.create({
    roomId: room._id,
    userId,
    username: user.username,
    hiderAvatar: user.selectedHiderAvatar,
    seekerAvatar: user.selectedSeekerAvatar,
    ready: true,
  });
  return room;
}

export async function joinRoom(userId, code) {
  const room = await findRoomOrThrow(code);
  const existing = await GamePlayer.findOne({ roomId: room._id, userId });
  // Existing active members can always re-open the room, even during a match (reconnects, reloads).
  if (existing?.active) return room;

  if (room.status !== 'lobby') throw new AppError('This match has already started', 409);

  await assertNotInRoom(userId);

  const count = await GamePlayer.countDocuments({ roomId: room._id, active: true });
  if (count >= room.maxPlayers) throw new AppError('This room is full', 409);

  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  try {
    if (existing) {
      Object.assign(existing, {
        active: true,
        ready: false,
        username: user.username,
        hiderAvatar: user.selectedHiderAvatar,
        seekerAvatar: user.selectedSeekerAvatar,
        joinedAt: new Date(),
      });
      await existing.save();
    } else {
      await GamePlayer.create({
        roomId: room._id,
        userId,
        username: user.username,
        hiderAvatar: user.selectedHiderAvatar,
        seekerAvatar: user.selectedSeekerAvatar,
      });
    }
  } catch (err) {
    if (err.code === 11000) throw new AppError('You are already in this room', 409);
    throw err;
  }
  return room;
}

export async function leaveRoom(userId, code) {
  const room = await findRoomOrThrow(code);
  const membership = await requireMember(userId, room);

  if (room.hostId.toString() === userId) {
    return cancelRoomInternal(room);
  }
  if (room.status === 'playing') {
    // Leaving mid-match counts as elimination (spec: voluntary exit).
    gameEngine.voluntaryExit({ code, userId });
    membership.active = false;
    await membership.save();
    return { left: true, eliminated: true };
  }

  membership.active = false;
  await membership.save();
  clearPlayer(room._id, userId);
  return { left: true };
}

export async function setReady(userId, code, ready) {
  const room = await findRoomOrThrow(code);
  requireLobby(room);
  const membership = await requireMember(userId, room);
  // The host is always ready; their toggle is ignored.
  membership.ready = room.hostId.toString() === userId ? true : ready;
  await membership.save();
  return membership;
}

export async function removeMember(hostId, code, targetUserId) {
  const room = await findRoomOrThrow(code);
  requireHost(hostId, room);
  requireLobby(room);
  if (targetUserId === hostId) throw new AppError('The host cannot remove themselves', 400);

  const membership = await getActiveMembership(targetUserId, room._id);
  if (!membership) throw new AppError('That player is not in this room', 404);
  membership.active = false;
  await membership.save();
  clearPlayer(room._id, targetUserId);
  return { removedUserId: targetUserId };
}

export async function setPlayingArea(hostId, code, area) {
  const room = await findRoomOrThrow(code);
  requireHost(hostId, room);
  requireLobby(room);
  room.playingArea = { center: { lat: area.lat, lng: area.lng }, radiusM: area.radiusM };
  await room.save();
  return room;
}

// Used by GPS updates: the player must be an active member of a match in progress.
export async function requirePlayingMember(userId, code) {
  const room = await findRoomOrThrow(code);
  if (room.status !== 'playing') throw new AppError('The match is not in progress', 409);
  const membership = await requireMember(userId, room);
  return { room, membership };
}

export async function updateSettings(hostId, code, patch) {
  const room = await findRoomOrThrow(code);
  requireHost(hostId, room);
  requireLobby(room);
  for (const [key, value] of Object.entries(patch)) room.settings[key] = value;
  await room.save();
  return room;
}

async function cancelRoomInternal(room) {
  gameEngine.stop(room.roomCode);
  room.status = 'cancelled';
  room.endedAt = new Date();
  await room.save();
  await GamePlayer.updateMany({ roomId: room._id, active: true }, { active: false });
  clearRoom(room._id);
  return { cancelled: true };
}

export async function cancelRoom(hostId, code) {
  const room = await findRoomOrThrow(code);
  requireHost(hostId, room);
  if (!OPEN_STATUSES.includes(room.status)) throw new AppError('This room is already closed', 409);
  return cancelRoomInternal(room);
}

// Host starts the match: validates the lobby, then assigns roles and avatars on the server.
export async function startMatch(hostId, code) {
  const room = await findRoomOrThrow(code);
  requireHost(hostId, room);
  requireLobby(room);

  const members = await GamePlayer.find({ roomId: room._id, active: true });
  if (members.length < MIN_PLAYERS) {
    throw new AppError(`At least ${MIN_PLAYERS} players are needed to start (currently ${members.length})`, 409);
  }
  if (members.some((m) => !m.ready)) throw new AppError('All players must be ready before starting', 409);
  if (room.playingArea?.center?.lat == null) throw new AppError('Set a playing area before starting', 409);

  const roles = assignRoles(members.map((m) => m.userId.toString()));
  await Promise.all(
    members.map((m) => {
      m.role = roles[m.userId.toString()];
      m.avatarId = m.role === 'seeker' ? m.seekerAvatar : m.hiderAvatar;
      return m.save();
    })
  );

  room.status = 'playing';
  room.startedAt = new Date();
  await room.save();
  return room;
}

// What one viewer may see. Other players' roles are never included.
export async function getRoomView(code, viewerId) {
  const room = await findRoomOrThrow(code);
  const members = await GamePlayer.find({ roomId: room._id, active: true }).sort({ joinedAt: 1 });
  const me = members.find((m) => m.userId.toString() === viewerId) || null;
  // Only current members may see the roster.
  if (!me) throw new AppError('You are not in this room', 403);
  const live = gameEngine.snapshot(room.roomCode, viewerId);

  return {
    code: room.roomCode,
    name: room.name,
    status: room.status,
    hostId: room.hostId.toString(),
    maxPlayers: room.maxPlayers,
    settings: room.settings,
    startedAt: room.startedAt,
    playingArea: room.playingArea?.center?.lat != null ? room.playingArea : null,
    playerCount: members.length,
    zone: live?.zone || null,
    aliveCount: live?.aliveCount ?? members.length,
    winner: room.winner || null,
    slotsAvailable: Math.max(0, room.maxPlayers - members.length),
    canStart: room.status === 'lobby' && !!room.playingArea?.center?.lat && members.length >= MIN_PLAYERS && members.every((m) => m.ready || m.userId.toString() === room.hostId.toString()),
    members: members.map((m) => ({
      userId: m.userId.toString(),
      username: m.username,
      isHost: m.userId.toString() === room.hostId.toString(),
      ready: m.ready,
      hiderAvatar: m.hiderAvatar,
      seekerAvatar: m.seekerAvatar,
    })),
    me: {
      userId: viewerId,
      role: me.role,
      avatarId: me.avatarId,
      isHost: room.hostId.toString() === viewerId,
      health: live?.me?.health ?? 100,
      status: live?.me?.status ?? me.status ?? 'alive',
    },
  };
}

export async function getCurrentRoomCode(userId) {
  const current = await findCurrentMembership(userId);
  return current ? current.room.roomCode : null;
}
