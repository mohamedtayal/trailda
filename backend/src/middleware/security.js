import { getDbSync } from '../config/database.js';
import { formatError } from '../utils/helpers.js';

export const checkNotBlocked = (req, res, next) => {
  const userId = req.user.id;
  const targetId = req.params.id || req.body.userId || req.params.userId;
  
  if (!targetId) return next();

  const db = getDbSync();
  const block = db.prepare(`
    SELECT id FROM blocks 
    WHERE (blocker_id = ? AND blocked_id = ?) 
       OR (blocker_id = ? AND blocked_id = ?)
  `).get(userId, targetId, targetId, userId);

  if (block) {
    return res.status(403).json(formatError('Cannot interact with this user'));
  }
  
  next();
};

export const checkMatchAccess = (req, res, next) => {
  const userId = req.user.id;
  const matchId = req.params.matchId || req.params.id;

  const db = getDbSync();
  const match = db.prepare(`
    SELECT * FROM matches 
    WHERE id = ? AND is_active = 1 
    AND (user1_id = ? OR user2_id = ?)
  `).get(matchId, userId, userId);

  if (!match) {
    return res.status(404).json(formatError('Match not found or inactive'));
  }

  const otherUserId = match.user1_id === userId ? match.user2_id : match.user1_id;
  const block = db.prepare(`
    SELECT id FROM blocks 
    WHERE (blocker_id = ? AND blocked_id = ?) 
       OR (blocker_id = ? AND blocked_id = ?)
  `).get(userId, otherUserId, otherUserId, userId);

  if (block) {
    return res.status(403).json(formatError('Cannot access this conversation'));
  }

  req.match = match;
  req.otherUserId = otherUserId;
  next();
};

const messageTimestamps = new Map();

export const messageRateLimit = (req, res, next) => {
  const userId = req.user.id;
  const now = Date.now();
  const windowMs = 60000;
  const maxMessages = 30;

  if (!messageTimestamps.has(userId)) {
    messageTimestamps.set(userId, []);
  }

  const timestamps = messageTimestamps.get(userId).filter(t => now - t < windowMs);
  
  if (timestamps.length >= maxMessages) {
    return res.status(429).json(formatError('Too many messages. Please slow down.'));
  }

  timestamps.push(now);
  messageTimestamps.set(userId, timestamps);
  next();
};
