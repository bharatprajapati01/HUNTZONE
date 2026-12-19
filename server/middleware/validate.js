import { AppError } from '../utils/AppError.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const message = result.error.issues[0]?.message || 'Invalid input';
    return next(new AppError(message, 422, result.error.flatten().fieldErrors));
  }
  req.body = result.data;
  next();
};
