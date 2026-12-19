export const avatarUrl = (role, id) =>
  `/avatars/${role === 'hider' ? 'hiders' : 'seekers'}/${id}.svg`;

export const RARITY_STYLES = {
  common: { label: 'COMMON', cls: 'border-white/20 text-muted' },
  rare: { label: 'RARE', cls: 'border-neon/50 text-neon' },
  legendary: { label: 'LEGENDARY', cls: 'border-warn/60 text-warn' },
};

export const isAvatarUnlocked = (avatar, user) =>
  avatar.rarity === 'common' || (user?.unlockedAvatars || []).includes(avatar.id);
