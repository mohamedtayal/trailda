import { body, param, query, validationResult } from 'express-validator';
import { formatError } from '../utils/helpers.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(formatError('Validation failed', errors.array()));
  }
  next();
};

export const signupValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/\d/)
    .withMessage('Password must contain a number'),
  validate
];

export const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate
];

export const profileValidation = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('birthdate').isDate().withMessage('Valid birthdate required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio max 500 characters'),
  body('looking_for').optional().isIn(['male', 'female', 'other', 'all']),
  body('min_age').optional().isInt({ min: 18, max: 99 }),
  body('max_age').optional().isInt({ min: 18, max: 99 }),
  validate
];

export const messageValidation = [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Message must be 1-1000 characters'),
  validate
];

export const reportValidation = [
  body('reason').isIn(['spam', 'inappropriate', 'harassment', 'fake', 'other']),
  body('description').optional().trim().isLength({ max: 500 }),
  validate
];

export const idParam = [
  param('id').isUUID().withMessage('Invalid ID format'),
  validate
];
