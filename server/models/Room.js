import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    detectionRadiusM: { type: Number, default: 100, min: 10, max: 1000 },
    taggingRadiusM: { type: Number, default: 20, min: 5, max: 100 },
    matchDurationMin: { type: Number, default: 30, min: 5, max: 120 },
    startRadiusM: { type: Number, default: 500, min: 50, max: 5000 },
    damagePerTick: { type: Number, default: 5, min: 1, max: 100 },
    damageIntervalSec: { type: Number, default: 10, min: 5, max: 120 },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true, unique: true, index: true, length: 6 },
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 40 },
    status: { type: String, enum: ['lobby', 'playing', 'finished', 'cancelled'], default: 'lobby', index: true },
    maxPlayers: { type: Number, required: true, min: 5, max: 10 },
    settings: { type: settingsSchema, default: () => ({}) },
    // Filled in by the playing-area step (Phase 4).
    playingArea: {
      center: { lat: Number, lng: Number },
      radiusM: { type: Number, default: 500 },
    },
    startedAt: Date,
    endedAt: Date,
    winner: { type: String, enum: ['hiders', 'seekers', null], default: null },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export default mongoose.model('Room', roomSchema);
