import * as avatarService from '../services/avatarService.js';

export async function list(_req, res) {
  res.json({ avatars: avatarService.listAvatars() });
}

export async function select(req, res) {
  const user = await avatarService.selectAvatars(req.userId, req.body);
  res.json({ user });
}
