import * as roomService from '../services/roomService.js';
import { beginMatch } from '../services/matchOrchestrator.js';
import { broadcastRoom, closeRoom, removeFromRoom } from '../sockets/broadcast.js';
import { parseRoomCode } from '../validators/roomParams.js';

const io = (req) => req.app.get('io');

export async function create(req, res) {
  const room = await roomService.createRoom(req.userId, req.body);
  await broadcastRoom(io(req), room.roomCode);
  res.status(201).json({ code: room.roomCode, view: await roomService.getRoomView(room.roomCode, req.userId) });
}

export async function current(req, res) {
  res.json({ code: await roomService.getCurrentRoomCode(req.userId) });
}

export async function join(req, res) {
  const code = parseRoomCode(req.body.code);
  await roomService.joinRoom(req.userId, code);
  await broadcastRoom(io(req), code);
  res.json({ code, view: await roomService.getRoomView(code, req.userId) });
}

export async function view(req, res) {
  const code = parseRoomCode(req.params.code);
  res.json({ view: await roomService.getRoomView(code, req.userId) });
}

export async function leave(req, res) {
  const code = parseRoomCode(req.params.code);
  const result = await roomService.leaveRoom(req.userId, code);
  if (result.cancelled) closeRoom(io(req), code, 'The host left the room');
  else {
    removeFromRoom(io(req), code, req.userId);
    await broadcastRoom(io(req), code);
  }
  res.json(result);
}

export async function ready(req, res) {
  const code = parseRoomCode(req.params.code);
  await roomService.setReady(req.userId, code, req.body.ready);
  await broadcastRoom(io(req), code);
  res.json({ view: await roomService.getRoomView(code, req.userId) });
}

export async function removeMember(req, res) {
  const code = parseRoomCode(req.params.code);
  const { removedUserId } = await roomService.removeMember(req.userId, code, req.params.userId);
  removeFromRoom(io(req), code, removedUserId);
  await broadcastRoom(io(req), code);
  res.json({ removedUserId });
}

export async function updateSettings(req, res) {
  const code = parseRoomCode(req.params.code);
  await roomService.updateSettings(req.userId, code, req.body);
  await broadcastRoom(io(req), code);
  res.json({ view: await roomService.getRoomView(code, req.userId) });
}

export async function cancel(req, res) {
  const code = parseRoomCode(req.params.code);
  await roomService.cancelRoom(req.userId, code);
  closeRoom(io(req), code, 'The host cancelled the room');
  res.json({ cancelled: true });
}

export async function start(req, res) {
  const code = parseRoomCode(req.params.code);
  await beginMatch(io(req), req.userId, code);
  await broadcastRoom(io(req), code);
  res.json({ view: await roomService.getRoomView(code, req.userId) });
}

export async function setArea(req, res) {
  const code = parseRoomCode(req.params.code);
  await roomService.setPlayingArea(req.userId, code, req.body);
  await broadcastRoom(io(req), code);
  res.json({ view: await roomService.getRoomView(code, req.userId) });
}
