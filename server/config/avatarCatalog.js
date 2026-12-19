// Single source of truth for the 16 HUNTZONE characters.
// Characters are cosmetic only; they never affect gameplay values.
// rarity: 'common' = free by default, 'rare' and 'legendary' unlock via achievements (Phase 6).

export const AVATAR_ROLES = ['hider', 'seeker'];

export const AVATARS = [
  // ---- HIDERS ----
  { id: 'shadow-ninja', role: 'hider', name: 'Shadow Ninja', rarity: 'common', isDefault: true,
    description: 'Dark stealth outfit with black and blue styling.',
    palette: { bg: '#0A1A33', accent: '#3185FF', outfit: '#141B2B', outfitDark: '#080B12', skin: '#C68E6A', hair: '#0B0F18' },
    hair: 'hood', eyes: 'visor', accessory: 'bandana' },
  { id: 'urban-explorer', role: 'hider', name: 'Urban Explorer', rarity: 'common', isDefault: true,
    description: 'Modern explorer clothing with a backpack and utility gear.',
    palette: { bg: '#0F2A24', accent: '#35D07F', outfit: '#3A4A5C', outfitDark: '#222C38', skin: '#9C6B4E', hair: '#2A1B12' },
    hair: 'short', eyes: 'normal', accessory: 'backpack' },
  { id: 'street-runner', role: 'hider', name: 'Street Runner', rarity: 'common', isDefault: true,
    description: 'Sporty clothing and an athletic, fast-moving look.',
    palette: { bg: '#2A1A10', accent: '#FFAA35', outfit: '#E0E6F0', outfitDark: '#9AA6B8', skin: '#8D5A3B', hair: '#FFAA35' },
    hair: 'mohawk', eyes: 'shades', accessory: 'none' },
  { id: 'forest-survivor', role: 'hider', name: 'Forest Survivor', rarity: 'rare',
    description: 'Green outdoor clothing and a cap for the adventure look.',
    palette: { bg: '#0F2415', accent: '#7BC96F', outfit: '#3B5A2A', outfitDark: '#22361A', skin: '#E0B18C', hair: '#4A3320' },
    hair: 'cap', eyes: 'normal', accessory: 'scarf' },
  { id: 'night-phantom', role: 'hider', name: 'Night Phantom', rarity: 'rare',
    description: 'Mysterious purple and black styling with a flowing cape.',
    palette: { bg: '#1A0F2E', accent: '#B46BFF', outfit: '#1A1230', outfitDark: '#0C0818', skin: '#D9B9A0', hair: '#2A1D3F' },
    hair: 'long', eyes: 'mask', accessory: 'cape' },
  { id: 'cyber-scout', role: 'hider', name: 'Cyber Scout', rarity: 'rare',
    description: 'Futuristic clothing with neon blue details and goggles.',
    palette: { bg: '#06222E', accent: '#42A5FF', outfit: '#DDE8F5', outfitDark: '#7F93AD', skin: '#B07A56', hair: '#1E2A36' },
    hair: 'helmet', eyes: 'goggles', accessory: 'antenna' },
  { id: 'desert-adventurer', role: 'hider', name: 'Desert Adventurer', rarity: 'legendary',
    description: 'Desert explorer look in brown and sand tones, with a wide-brim hat.',
    palette: { bg: '#3A2A14', accent: '#E8B76A', outfit: '#A07A45', outfitDark: '#5E4424', skin: '#8B5A3C', hair: '#2B1C10' },
    hair: 'none', eyes: 'shades', accessory: 'hat' },
  { id: 'mystery-runner', role: 'hider', name: 'Mystery Runner', rarity: 'legendary',
    description: 'Hooded and masked, with a unique, mysterious appearance.',
    palette: { bg: '#1A1A22', accent: '#FF4545', outfit: '#2A2A36', outfitDark: '#15151D', skin: '#C9A38A', hair: '#2A2A36' },
    hair: 'hood', eyes: 'mask', accessory: 'earpiece' },

  // ---- SEEKERS ----
  { id: 'elite-hunter', role: 'seeker', name: 'Elite Hunter', rarity: 'common', isDefault: true,
    description: 'Professional hunter appearance in tactical clothing.',
    palette: { bg: '#0E1B33', accent: '#3185FF', outfit: '#1E2A44', outfitDark: '#111A2C', skin: '#E5B58E', hair: '#22170F' },
    hair: 'short', eyes: 'normal', accessory: 'shoulderpad' },
  { id: 'tactical-tracker', role: 'seeker', name: 'Tactical Tracker', rarity: 'common', isDefault: true,
    description: 'Tracker outfit with utility accessories and a field cap.',
    palette: { bg: '#1D2414', accent: '#C5D86D', outfit: '#4C5A2E', outfitDark: '#2D3819', skin: '#9A6A48', hair: '#3B4A22' },
    hair: 'cap', eyes: 'normal', accessory: 'chestplate' },
  { id: 'cyber-hunter', role: 'seeker', name: 'Cyber Hunter', rarity: 'common', isDefault: true,
    description: 'Futuristic blue armour with a visored high-tech helmet.',
    palette: { bg: '#061A2B', accent: '#42A5FF', outfit: '#2B63B8', outfitDark: '#173C73', skin: '#D7A987', hair: '#2B63B8' },
    hair: 'helmet', eyes: 'visor', accessory: 'shoulderpad' },
  { id: 'shadow-hunter', role: 'seeker', name: 'Shadow Hunter', rarity: 'rare',
    description: 'Dark stealth clothing with black and purple details.',
    palette: { bg: '#14091F', accent: '#9B4DFF', outfit: '#0E0E16', outfitDark: '#050508', skin: '#B98B6D', hair: '#0B0B12' },
    hair: 'long', eyes: 'shades', accessory: 'cape' },
  { id: 'night-guardian', role: 'seeker', name: 'Night Guardian', rarity: 'rare',
    description: 'Dark protective outfit with blue glowing details.',
    palette: { bg: '#0B1436', accent: '#4FA3FF', outfit: '#1B2A55', outfitDark: '#0E1830', skin: '#E2C0A0', hair: '#3C2A1E' },
    hair: 'short', eyes: 'visor', accessory: 'chestplate' },
  { id: 'speed-chaser', role: 'seeker', name: 'Speed Chaser', rarity: 'rare',
    description: 'Sporty tactical look in red and black with a headband.',
    palette: { bg: '#2A0A0A', accent: '#FF4545', outfit: '#14141A', outfitDark: '#07070A', skin: '#8E5F43', hair: '#14141A' },
    hair: 'mohawk', eyes: 'goggles', accessory: 'bandana' },
  { id: 'phantom-commander', role: 'seeker', name: 'Phantom Commander', rarity: 'legendary',
    description: 'Premium futuristic uniform with gold trim and a command antenna.',
    palette: { bg: '#0A0F1F', accent: '#E7D27A', outfit: '#2C1B4A', outfitDark: '#170D28', skin: '#F0C9A8', hair: '#E0E0E0' },
    hair: 'short', eyes: 'normal', accessory: 'antenna' },
  { id: 'special-agent', role: 'seeker', name: 'Special Agent', rarity: 'legendary',
    description: 'Professional agent look in a modern tactical outfit with an earpiece.',
    palette: { bg: '#101418', accent: '#F5F7FF', outfit: '#1B1F26', outfitDark: '#0B0E12', skin: '#B5825F', hair: '#0D0D0D' },
    hair: 'short', eyes: 'shades', accessory: 'earpiece' },
];

export const getAvatar = (id) => AVATARS.find((a) => a.id === id);

export const getAvatarForRole = (id, role) => {
  const avatar = getAvatar(id);
  return avatar && avatar.role === role ? avatar : undefined;
};
