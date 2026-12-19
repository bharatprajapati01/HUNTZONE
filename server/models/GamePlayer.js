import mongoose from 'mongoose';

// One row per user per room. `active` is false once a player leaves, is removed or the room ends.
const gamePlayerSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    username: { type: String, required: true },
    // Snapshot of the player's selections when they joined. Used for the lobby display.
    hiderAvatar: { type: String, required: true },
    seekerAvatar: { type: String, required: true },
    // Set only when the match starts. The avatar shown in play is the one for this role.
    role: { type: String, enum: ['hider', 'seeker', null], default: null },
    avatarId: { type: String, default: null },
    ready: { type: Boolean, default: false },
    health: { type: Number, default: 100, min: 0 },
    status: { type: String, enum: ['alive', 'eliminated'], default: 'alive' },
    eliminatedAt: Date,
    eliminationReason: { type: String, default: null },
    active: { type: Boolean, default: true, index: true },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

gamePlayerSchema.index({ roomId: 1, userId: 1 }, { unique: true });

export default mongoose.model('GamePlayer', gamePlayerSchema);
