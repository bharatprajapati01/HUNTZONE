import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SALT_ROUNDS = 12;

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), username: user.username }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register({ username, email, password }) {
  const existing = await User.findOne({ $or: [{ email }, { username }] }).lean();
  if (existing) {
    const field = existing.email === email ? 'Email' : 'Username';
    throw new AppError(`${field} is already taken`, 409);
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ username, email, passwordHash });
  return { user: user.toSafeJSON(), token: signToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }
  return { user: user.toSafeJSON(), token: signToken(user) };
}

export async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found', 404);
  return user;
}
