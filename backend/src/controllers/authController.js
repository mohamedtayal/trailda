import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDbSync } from '../config/database.js';
import { generateId, formatError, formatSuccess, sanitizeUser } from '../utils/helpers.js';

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
};

export const signup = async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = getDbSync();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(400).json(formatError('Email already registered'));
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = generateId();

    db.prepare(`
      INSERT INTO users (id, email, password_hash, created_at, updated_at, last_active)
      VALUES (?, ?, ?, datetime('now'), datetime('now'), datetime('now'))
    `).run(userId, email, passwordHash);

    const token = generateToken(userId);
    setTokenCookie(res, token);

    res.status(201).json(formatSuccess({ userId, token }, 'Account created successfully'));
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json(formatError('Failed to create account'));
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = getDbSync();

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json(formatError('Invalid credentials'));
    }

    if (!user.is_active) {
      return res.status(403).json(formatError('Account is deactivated'));
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json(formatError('Invalid credentials'));
    }

    const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(user.id);

    const token = generateToken(user.id);
    setTokenCookie(res, token);

    res.json(formatSuccess({
      user: sanitizeUser(user),
      hasProfile: !!profile,
      token
    }, 'Login successful'));
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json(formatError('Login failed'));
  }
};

export const logout = (req, res) => {
  res.clearCookie('token');
  res.json(formatSuccess(null, 'Logged out successfully'));
};

export const me = (req, res) => {
  try {
    const db = getDbSync();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
    const photos = db.prepare('SELECT * FROM photos WHERE user_id = ? ORDER BY position').all(req.user.id);

    res.json(formatSuccess({
      user: sanitizeUser(user),
      profile,
      photos,
      hasProfile: !!profile
    }));
  } catch (error) {
    console.error('Me error:', error);
    res.status(500).json(formatError('Failed to fetch user data'));
  }
};
