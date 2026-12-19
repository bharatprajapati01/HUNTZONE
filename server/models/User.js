import mongoose from 'mongoose';

const statisticsSchema = new mongoose.Schema(
  {
    matchesPlayed: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    hiderWins: { type: Number, default: 0 },
    seekerWins: { type: Number, default: 0 },
    eliminations: { type: Number, default: 0 },
    survivalSeconds: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 20 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    profileAvatar: { type: String, default: 'default' },
    selectedHiderAvatar: { type: String, default: 'shadow-ninja' },
    selectedSeekerAvatar: { type: String, default: 'elite-hunter' },
    unlockedAvatars: { type: [String], default: [] },
    statistics: { type: statisticsSchema, default: () => ({}) },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    profileAvatar: this.profileAvatar,
    selectedHiderAvatar: this.selectedHiderAvatar,
    selectedSeekerAvatar: this.selectedSeekerAvatar,
    unlockedAvatars: this.unlockedAvatars,
    statistics: this.statistics,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
