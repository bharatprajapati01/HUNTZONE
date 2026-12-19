import User from '../models/User.js';
import { AVATARS, getAvatarForRole } from '../config/avatarCatalog.js';
import { AppError } from '../utils/AppError.js';

export function listAvatars() {
  return AVATARS.map(({ palette, ...avatar }) => ({
    ...avatar,
    imageUrl: `/avatars/${avatar.role === 'hider' ? 'hiders' : 'seekers'}/${avatar.id}.svg`,
  }));
}

export function isUnlocked(avatar, user) {
  return avatar.rarity === 'common' || (user.unlockedAvatars || []).includes(avatar.id);
}

// Applies preference changes. Only unlocked characters of the matching role are accepted.
export async function selectAvatars(userId, { hiderAvatar, seekerAvatar }) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  const apply = (id, role) => {
    const avatar = getAvatarForRole(id, role);
    if (!avatar) throw new AppError(`Unknown ${role} character`, 422);
    if (!isUnlocked(avatar, user)) throw new AppError(`${avatar.name} is locked`, 403);
    return avatar.id;
  };

  if (hiderAvatar) user.selectedHiderAvatar = apply(hiderAvatar, 'hider');
  if (seekerAvatar) user.selectedSeekerAvatar = apply(seekerAvatar, 'seeker');
  await user.save();
  return user.toSafeJSON();
}

// Called by the achievement system (Phase 6) when a rare or legendary character is earned.
export async function unlockAvatar(userId, avatarId) {
  await User.updateOne({ _id: userId }, { $addToSet: { unlockedAvatars: avatarId } });
}
