import mongoose from 'mongoose';

// One completed match. Contains results only: no GPS positions or movement history.
const participantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    username: { type: String, required: true },
    role: { type: String, enum: ['hider', 'seeker'], required: true },
    avatarId: { type: String, required: true },
    status: { type: String, enum: ['alive', 'eliminated'], required: true },
    eliminationReason: { type: String, default: null },
    survivalSeconds: { type: Number, default: 0 },
    tags: { type: Number, default: 0 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    durationSec: { type: Number, required: true },
    winner: { type: String, enum: ['hiders', 'seekers'], required: true },
    reason: { type: String, required: true },
    playerCount: { type: Number, required: true },
    participants: { type: [participantSchema], default: [] },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

matchSchema.index({ 'participants.userId': 1, endedAt: -1 });

export default mongoose.model('Match', matchSchema);
