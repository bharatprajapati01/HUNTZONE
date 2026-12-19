import { randomInt } from 'node:crypto';

// No 0/O or 1/I to avoid misreading codes on a phone screen.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LENGTH = 6;

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export const ROOM_CODE_PATTERN = new RegExp(`^[${ALPHABET}]{${LENGTH}}$`);
