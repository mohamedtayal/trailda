import jwt from 'jsonwebtoken';
import { getDbSync } from '../config/database.js';
import { formatError } from '../utils/helpers.js';

export const authenticate = (req, res, next) => {
  try {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json(formatError('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const db = getDbSync();
    
    const user = db.prepare('SELECT id, email, is_active FROM users WHERE id = ?').get(decoded.userId);
    
    if (!user || !user.is_active) {
      return res.status(401).json(formatError('User not found or inactive'));
    }

    db.prepare('UPDATE users SET last_active = datetime("now") WHERE id = ?').run(user.id);
    
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json(formatError('Token expired'));
    }
    return res.status(401).json(formatError('Invalid token'));
  }
};

export const optionalAuth = (req, res, next) => {
  try {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const db = getDbSync();
      const user = db.prepare('SELECT id, email, is_active FROM users WHERE id = ?').get(decoded.userId);
      if (user && user.is_active) {
        req.user = user;
      }
    }
  } catch (error) {
    // Ignore
  }
  next();
};
