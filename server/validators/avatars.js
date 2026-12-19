import { z } from 'zod';

const avatarId = z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/);

export const avatarSelectionSchema = z
  .object({ hiderAvatar: avatarId.optional(), seekerAvatar: avatarId.optional() })
  .refine((v) => v.hiderAvatar || v.seekerAvatar, { message: 'Choose a Hider or Seeker character to save' });
